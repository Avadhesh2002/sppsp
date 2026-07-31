import * as XLSX from 'xlsx';

/**
 * generateMasterExcel
 * Downloads complete student data as Excel (.xlsx)
 * All registration fields included, class-wise sorted
 */
export const generateMasterExcel = (students) => {
  const CLASS_ORDER = ['Nursery','LKG','UKG','1','2','3','4','5','6','7','8','9','10','11','12'];

  const sorted = [...students].sort((a, b) => {
    const ai = CLASS_ORDER.indexOf(a.class);
    const bi = CLASS_ORDER.indexOf(b.class);
    if (ai !== bi) return ai - bi;
    return (a.name || '').localeCompare(b.name || '');
  });

  const fmtDate = (d) => {
    if (!d) return '';
    const dt = new Date(d);
    return isNaN(dt) ? '' : dt.toLocaleDateString('en-GB');
  };

  const v = (val) => (val !== undefined && val !== null && String(val).trim() !== '') ? String(val).trim() : '';

  // ── COLUMN HEADERS (same order as registration form) ──────────────────────
  const headers = [
    'S.No',
    'Admission No. (UID)',
    'Class',
    'Section',
    'Student Full Name',
    'Gender',
    'Date of Birth',
    'Category',
    'Blood Group',
    'Aadhar Number',
    'PEN Number',
    // Father
    "Father's Name",
    "Father's Mobile",
    "Father's Occupation",
    "Father's Qualification",
    "Father's Aadhar No.",
    // Mother
    "Mother's Name",
    "Mother's Mobile",
    "Mother's Occupation",
    "Mother's Aadhar No.",
    // Guardian
    "Guardian's Name",
    "Guardian's Mobile",
    "Guardian Relation",
    "Guardian Occupation",
    // Contact
    'Parent Email',
    'WhatsApp Number',
    // Address
    'Residential Address',
    'City',
    'District',
    'State',
    'Pincode',
    'Permanent Address',
    'Permanent City',
    'Permanent District',
    'Permanent State',
    'Permanent Pincode',
    'Permanent Same as Residential',
    // Previous School
    'Previous School Name',
    'Previous School Class',
    'Previous School Year',
    // Transport
    'Transport Required',
    'Transport Mode',
    'Transport Route',
    // Admin
    'Admission Type',
    'Account Status',
    'Admission Date',
    'Academic Year',
    'Sibling in School',
    // Documents
    'TC Submitted',
    'Migration Cert.',
    'Character Cert.',
    'Caste Cert.',
    'Birth Cert.',
    'Mark Sheet',
    '5 Photos',
    'Student Aadhar Copy',
    'Father Aadhar Copy',
    'Mother Aadhar Copy',
  ];

  // ── ROWS ─────────────────────────────────────────────────────────────────
  const rows = sorted.map((s, i) => ({
    'S.No':                        i + 1,
    'Admission No. (UID)':         v(s.UID),
    'Class':                       v(s.class),
    'Section':                     v(s.section),
    'Student Full Name':           v(s.name),
    'Gender':                      v(s.gender),
    'Date of Birth':               fmtDate(s.dateOfBirth),
    'Category':                    v(s.category),
    'Blood Group':                 v(s.bloodGroup),
    'Aadhar Number':               v(s.aadharNumber),
    'PEN Number':                  v(s.penNumber),
    "Father's Name":               v(s.fatherName),
    "Father's Mobile":             v(s.fatherMobile),
    "Father's Occupation":         v(s.fatherOccupation),
    "Father's Qualification":      v(s.fatherQualification),
    "Father's Aadhar No.":         v(s.fatherAadharNumber),
    "Mother's Name":               v(s.motherName),
    "Mother's Mobile":             v(s.motherMobile),
    "Mother's Occupation":         v(s.motherOccupation),
    "Mother's Aadhar No.":         v(s.motherAadharNumber),
    "Guardian's Name":             v(s.guardianName),
    "Guardian's Mobile":           v(s.guardianMobile),
    'Guardian Relation':           v(s.guardianRelation),
    'Guardian Occupation':         v(s.guardianOccupation),
    'Parent Email':                v(s.parentEmail),
    'WhatsApp Number':             v(s.whatsappNumber),
    'Residential Address':         v(s.address),
    'City':                        v(s.city),
    'District':                    v(s.district),
    'State':                       v(s.state),
    'Pincode':                     v(s.pincode),
    'Permanent Address':           v(s.permanentAddress),
    'Permanent City':              v(s.permanentCity),
    'Permanent District':          v(s.permanentDistrict),
    'Permanent State':             v(s.permanentState),
    'Permanent Pincode':           v(s.permanentPincode),
    'Permanent Same as Residential': s.permanentAddressSameAsResidential ? 'Yes' : 'No',
    'Previous School Name':        v(s.previousSchoolName),
    'Previous School Class':       v(s.previousSchoolClass),
    'Previous School Year':        v(s.previousSchoolYear),
    'Transport Required':          s.transportRequired ? 'Yes' : 'No',
    'Transport Mode':              v(s.transportMode),
    'Transport Route':             v(s.transportRoute),
    'Admission Type':              v(s.admissionType),
    'Account Status':              v(s.accountStatus),
    'Admission Date':              fmtDate(s.admissionDate),
    'Academic Year':               v(s.academicYear),
    'Sibling in School':           v(s.siblingName),
    'TC Submitted':                s.documents?.transferCertificate  ? 'Yes' : 'No',
    'Migration Cert.':             s.documents?.migrationCertificate ? 'Yes' : 'No',
    'Character Cert.':             s.documents?.characterCertificate ? 'Yes' : 'No',
    'Caste Cert.':                 s.documents?.casteCertificate     ? 'Yes' : 'No',
    'Birth Cert.':                 s.documents?.birthCertificate     ? 'Yes' : 'No',
    'Mark Sheet':                  s.documents?.markSheet            ? 'Yes' : 'No',
    '5 Photos':                    s.documents?.fivePhotos           ? 'Yes' : 'No',
    'Student Aadhar Copy':         s.documents?.studentAadhar        ? 'Yes' : 'No',
    'Father Aadhar Copy':          s.documents?.fatherAadhar         ? 'Yes' : 'No',
    'Mother Aadhar Copy':          s.documents?.motherAadhar         ? 'Yes' : 'No',
  }));

  // ── BUILD WORKBOOK ────────────────────────────────────────────────────────
  const wb = XLSX.utils.book_new();

  // Sheet 1 — Full Master Data
  const ws = XLSX.utils.json_to_sheet(rows, { header: headers });

  // Column widths
  const colWidths = headers.map(h => {
    const wideFields = ['Residential Address','Permanent Address',"Father's Name","Mother's Name",'Student Full Name','Guardian\'s Name'];
    if (wideFields.includes(h)) return { wch: 35 };
    if (h === 'S.No') return { wch: 5 };
    if (h.includes('Mobile') || h.includes('Aadhar') || h.includes('Date')) return { wch: 16 };
    return { wch: 20 };
  });
  ws['!cols'] = colWidths;

  // Freeze top row
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };

  XLSX.utils.book_append_sheet(wb, ws, 'Master List');

  // Sheet 2 — Class-wise summary
  const classCounts = {};
  sorted.forEach(s => { classCounts[s.class] = (classCounts[s.class] || 0) + 1; });
  const summaryRows = CLASS_ORDER
    .filter(c => classCounts[c])
    .map((c, i) => ({ 'S.No': i + 1, 'Class': c, 'Total Students': classCounts[c] }));
  summaryRows.push({ 'S.No': '', 'Class': 'TOTAL', 'Total Students': sorted.length });

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 6 }, { wch: 12 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Class Summary');

  // ── DOWNLOAD ─────────────────────────────────────────────────────────────
  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `SPPS_MasterList_${today}.xlsx`);
};
