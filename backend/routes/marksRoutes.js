const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/authMiddleware');
const { 
    bulkEnterMarks, 
    getClassRankList, 
    getStudentReportCard 
} = require('../controllers/marksController');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Mark = require('../models/Mark');
const Exam = require('../models/Exam');
const TeacherAssignment = require('../models/TeacherAssignment');

// Shared guard: teacher must be assigned to (classId, subjectId) OR be classTeacher of classId
const assertTeacherCanAccess = async (req, classId, subjectId) => {
    if (req.user.role !== 'teacher') return true; // admin can access all
    const assigned = await TeacherAssignment.findOne({ teacherId: req.user._id, classId, subjectId });
    if (assigned) return true;
    const cls = await Class.findById(classId).select('classTeacher');
    return !!(cls?.classTeacher && cls.classTeacher.toString() === req.user._id.toString());
};

router.post('/bulk-enter', protect, authorize('teacher', 'admin'), bulkEnterMarks);

// Rank list for Admin/Teachers
router.get('/ranklist/:classId/:examId', protect, authorize('admin', 'teacher'), getClassRankList);

// Report card for Student/Admin/Teacher
router.get('/report-card/:studentId/:examId', protect, getStudentReportCard);

router.get('/check-lock/:examId/:subjectId/:classId', protect, authorize('teacher', 'admin'), async (req, res) => {
    try {
        const { examId, subjectId, classId } = req.params;

        if (!(await assertTeacherCanAccess(req, classId, subjectId))) {
            return res.status(403).json({ message: "Not authorized for this subject/class" });
        }

        // Does any mark exist for this exam/subject/class yet?
        const firstEntry = await Mark.findOne({ examId, subjectId, classId }).sort({ createdAt: 1 });

        // NEW LOCK: locked once results are published — except for the
        // class teacher of this class (or admin), who can still edit.
        const exam = await Exam.findById(examId).select('status resultsPublished');
        const published = !!exam?.resultsPublished;

        let isLocked = false;
        if (published && req.user.role === 'teacher') {
            const cls = await Class.findById(classId).select('classTeacher');
            const isClassTeacher = cls?.classTeacher &&
                cls.classTeacher.toString() === req.user._id.toString();
            isLocked = !isClassTeacher;
        }

        res.json({
            isLocked,
            exists: !!firstEntry,
            published,
            examStatus: exam?.status || null,
        });
    } catch (error) {
        res.status(500).json({ message: "Lock check failed" });
    }
});


router.get('/roster/:examId/:subjectId/:classId', protect, authorize('teacher', 'admin'), async (req, res) => {
    try {
        const { examId, subjectId, classId } = req.params;

        if (!(await assertTeacherCanAccess(req, classId, subjectId))) {
            return res.status(403).json({ message: "Not authorized for this subject/class" });
        }

        // 1. Get the Class Name to find the students
        const targetClass = await Class.findById(classId);
        if (!targetClass) return res.status(404).json({ message: "Class not found" });

        // 2. Fetch Roster
        const students = await Student.find({ 
            class: targetClass.className, 
            accountStatus: 'active' 
        }).select('name UID').sort({ name: 1 });

        // 3. Fetch Marks (The most critical part)
        // We find all marks for this specific exam and subject in this class
        const existingMarks = await Mark.find({ 
            examId: examId, 
            subjectId: subjectId, 
            classId: classId 
        });

        // 4. THE MATCHING ENGINE (Use .toString() to be 100% safe)
        const rosterWithMarks = students.map(student => {
            // Compare the Student ID to the Mark's Student ID
            const markRecord = existingMarks.find(m => 
                m.studentId.toString() === student._id.toString()
            );

            return {
                _id: student._id,
                name: student.name,
                UID: student.UID,
                // If markRecord exists, extract marksObtained, else empty string
                savedMarks: markRecord ? markRecord.marksObtained : '',
                savedRemarks: markRecord ? markRecord.remarks : ''
            };
        });

        res.json(rosterWithMarks);
    } catch (error) {
        console.error("DEBUG_ROSTER_ERROR:", error);
        res.status(500).json({ message: "Data merge failed" });
    }
});


module.exports = router;
