import * as XLSX from 'xlsx';
import { SchoolAnalysisReport, PageAnalysisResult } from '../types';
import { EXPECTED_DOCUMENTS, MAIN_REPORT_TITLE } from '../constants';

export const exportReportsToExcel = (reports: SchoolAnalysisReport[]) => {
  // 1. Prepare Header Row
  // Columns: No, School, [DocType1, DocType2...], Unknown, Missing List
  const docHeaders = EXPECTED_DOCUMENTS.map(doc => doc.name);
  const headers = [
    "연번",
    "학교명",
    ...docHeaders,
    "기타/알수없음",
    "누락된 서류 목록"
  ];

  // 2. Prepare Data Rows
  const data = reports.map((report, index) => {
    const row: any[] = [
      index + 1,
      report.schoolName
    ];

    // Add counts for each expected doc
    EXPECTED_DOCUMENTS.forEach(doc => {
      row.push(report.summary[doc.name] || 0);
    });

    // Add unknown count
    row.push(report.summary['기타/알수없음'] || 0);

    // Add missing docs list as a comma-separated string
    row.push(report.missingDocuments.length > 0 ? report.missingDocuments.join(", ") : "없음");

    return row;
  });

  // 3. Create Worksheet Data array
  const wsData = [
    [MAIN_REPORT_TITLE], // Main Title Row
    [], // Spacer Row
    headers, // Column Headers
    ...data // Data Rows
  ];

  // 4. Create Sheet
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Merge the title cell across all columns for aesthetics
  if (!ws['!merges']) ws['!merges'] = [];
  ws['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } });

  // Adjust column widths slightly
  const wscols = [
    { wch: 6 },  // No
    { wch: 20 }, // School Name
    ...docHeaders.map(() => ({ wch: 15 })), // Docs
    { wch: 15 }, // Unknown
    { wch: 50 }  // Missing List
  ];
  ws['!cols'] = wscols;

  // 5. Create Workbook and Download
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "검토결과");

  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  XLSX.writeFile(wb, `교육공무원_근무평정_검토결과_${dateStr}.xlsx`);
};

// New function for detailed data export
export const exportDetailedDataToExcel = (reports: SchoolAnalysisReport[]) => {
  const wb = XLSX.utils.book_new();
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  // 1. Create the Summary Sheet (same as basic export)
  exportReportsToExcelToBook(reports, wb);

  // 2. Group all data by Document Type
  const categorizedData: Record<string, any[]> = {};

  reports.forEach(report => {
    report.results.forEach((page: PageAnalysisResult) => {
      if (!page.detectedType || page.detectedType === "기타/알수없음" || page.detectedType === "Unknown") return;
      
      // Get extracted data
      const data = page.extractedData;
      if (!data) return;

      // Ensure array
      const dataArray = Array.isArray(data) ? data : [data];

      if (!categorizedData[page.detectedType]) {
        categorizedData[page.detectedType] = [];
      }

      // Add School Name to every row and push to category
      dataArray.forEach(row => {
        // Create a new object with School Name as the first property
        const enrichedRow = {
          "학교명": report.schoolName,
          ...row
        };
        categorizedData[page.detectedType].push(enrichedRow);
      });
    });
  });

  // 3. Create a Sheet for each Document Type
  Object.keys(categorizedData).forEach(docType => {
    const rows = categorizedData[docType];
    if (rows.length === 0) return;

    const ws = XLSX.utils.json_to_sheet(rows);
    
    // Clean sheet name (Excel limits length to 31 chars and bans certain chars)
    let sheetName = docType.replace(/[\\/?*[\]]/g, "").substring(0, 31);
    
    // Ensure unique sheet names
    if (wb.SheetNames.includes(sheetName)) {
        let counter = 1;
        while(wb.SheetNames.includes(`${sheetName.substring(0, 28)}(${counter})`)) {
            counter++;
        }
        sheetName = `${sheetName.substring(0, 28)}(${counter})`;
    }

    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  XLSX.writeFile(wb, `교육공무원_상세데이터_통합_${dateStr}.xlsx`);
};

// Helper to reuse the summary logic but append to existing workbook
const exportReportsToExcelToBook = (reports: SchoolAnalysisReport[], wb: XLSX.WorkBook) => {
  const docHeaders = EXPECTED_DOCUMENTS.map(doc => doc.name);
  const headers = [
    "연번",
    "학교명",
    ...docHeaders,
    "기타/알수없음",
    "누락된 서류 목록"
  ];

  const data = reports.map((report, index) => {
    const row: any[] = [
      index + 1,
      report.schoolName
    ];
    EXPECTED_DOCUMENTS.forEach(doc => {
      row.push(report.summary[doc.name] || 0);
    });
    row.push(report.summary['기타/알수없음'] || 0);
    row.push(report.missingDocuments.length > 0 ? report.missingDocuments.join(", ") : "없음");
    return row;
  });

  const wsData = [
    [MAIN_REPORT_TITLE],
    [],
    headers,
    ...data
  ];

  const ws = XLSX.utils.aoa_to_sheet(wsData);
  if (!ws['!merges']) ws['!merges'] = [];
  ws['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } });
  
  const wscols = [
    { wch: 6 }, { wch: 20 }, ...docHeaders.map(() => ({ wch: 15 })), { wch: 15 }, { wch: 50 }
  ];
  ws['!cols'] = wscols;

  XLSX.utils.book_append_sheet(wb, ws, "검토요약");
};