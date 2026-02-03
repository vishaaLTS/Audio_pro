
export enum ToolType {
  REMOVER = 'REMOVER',
  CUTTER = 'CUTTER',
  JOINER = 'JOINER',
  CONVERTER = 'CONVERTER'
}

export interface AudioTrack {
  id: string;
  name: string;
  buffer: AudioBuffer;
  startTime: number;
  duration: number;
}

export interface SelectionRange {
  start: number;
  end: number;
}
