export type Ratio = '1080x1350' | '1080x1080' | '1080x1920';
export type FontName = 'Poppins' | 'Montserrat' | 'Playfair Display' | 'Arial';

export const FONTS: readonly FontName[] = ['Poppins', 'Montserrat', 'Playfair Display', 'Arial'];
export const RATIOS: readonly Ratio[] = ['1080x1350', '1080x1080', '1080x1920'];

export interface ChartState {
  // text
  brand: string;
  showLogo: boolean;
  title: string;
  price: string;
  note: string;
  font: FontName;
  titleSize: number;
  textColor: string;
  // table data: rows[i][0] is the row label, the rest line up with `cols`
  cols: string[];
  rows: string[][];
  // background
  opacity: number; // 0-100
  base: string;
  bgZoom: number; // 1-3
  bgX: number; // 0-100 focal point
  bgY: number; // 0-100 focal point
  // glass
  blur: number;
  glass: number; // 0-100 tint strength
  glassColor: string;
  radius: number;
  // output
  ratio: Ratio;
}

/** Keys that map to a simple form control (everything except the table data). */
export type FieldKey = Exclude<keyof ChartState, 'cols' | 'rows'>;

export type BgImage = HTMLImageElement;
