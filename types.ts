export enum AnalysisStatus {
  IDLE = 'IDLE',
  LOADING_PDF = 'LOADING_PDF',
  ANALYZING = 'ANALYZING',
  EXTRACTING_DATA = 'EXTRACTING_DATA', // New status for deep extraction
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface DocumentTypeDefinition {
  id: string;
  name: string; // The specific header name to look for
  category: string; // High level category
  required: boolean;
}

export interface PageAnalysisResult {
  pageNumber: number;
  detectedType: string | null; // The exact type string found or mapped
  originalHeader: string; // The raw text read by AI for debugging
  confidence: number;
  imageUrl?: string; // For preview
  extractedData?: any[] | Record<string, any>; // New: Store the extracted table/form data
}

export interface SchoolAnalysisReport {
  schoolName: string;
  results: PageAnalysisResult[];
  summary: Record<string, number>; // Document Type Name -> Count
  missingDocuments: string[];
}

export interface ProcessingState {
  status: AnalysisStatus;
  progress: number; // 0 to 100
  currentTask?: string;
  error?: string;
  report?: SchoolAnalysisReport;
}