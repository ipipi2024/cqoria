export interface HighlightPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Highlight {
  _id?: string;
  page: number;
  text: string;
  position: HighlightPosition;
  color: string;
  note?: string;
  createdAt: Date;
}

export interface TextSelection {
  text: string;
  page: number;
  position: HighlightPosition;
}

export interface HighlightCreationData {
  page: number;
  text: string;
  position: HighlightPosition;
  color?: string;
  note?: string;
}