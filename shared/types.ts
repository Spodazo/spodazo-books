import type { BookAudience } from "./audience";
export type { BookAudience } from "./audience";
export type PageTemplate = "one-up" | "two-up" | "three-up";
export type CharacterRender = "scene" | "cutout";
export type PageElementRole = "title" | "tagline" | "author" | "date" | "body" | "end" | "back";
export type TextAlign = "left" | "center" | "right";

export type PageElement = {
  id: string;
  type: "text" | "image" | "shape";
  shape?: "rectangle" | "circle";
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  text?: string;
  imageAsset?: string;
  imageUrl?: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  align?: TextAlign;
  frame?: string;
  frameColor?: string;
  fit?: "cover" | "contain";
  /** Visible point inside a filled picture, 0–100. 50 is the center. */
  focusX?: number;
  focusY?: number;
  opacity?: number;
  role?: PageElementRole;
};

export type PageLayout = {
  elements: PageElement[];
  background?: string;
};

export type PageJumpLink = {
  page: number;
  label: string;
  top: number;
  left: number;
  width: number;
  height: number;
};

export type BookPage = {
  id: string;
  sourcePage: number;
  kind: "story" | "facsimile";
  title: string;
  paragraphs: string[];
  imageAsset: string;
  fullPageAsset: string;
  imageUrl: string;
  fullPageUrl: string;
  position: "top" | "bottom";
  focalPoint: string;
  alt?: string;
  elements: PageElement[];
  background: string;
  /** Tappable song-list / contents / index hits on this facsimile page. */
  links?: PageJumpLink[];
};

export type Book = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  author: string;
  date: string;
  cover: string;
  pdf: string;
  color: string;
  sortOrder: number;
  hidden: boolean;
  published: boolean;
  archived: boolean;
  audience: BookAudience;
  pageTemplate: PageTemplate;
  characterRender: CharacterRender;
  pageBackground: string;
  pageTexture: string;
  spreadBackground: string;
  textFont: string;
  textColor: string;
  titleLayout: PageLayout;
  coverLayout: PageLayout;
  backCoverLayout: PageLayout;
  endLayout: PageLayout;
  pages: BookPage[];
  createdAt?: string;
  updatedAt?: string;
};

export type PublicBook = Book & {
  coverUrl: string;
  pdfUrl: string;
  pageCount: number;
  /** Phone edition of Echoes or Restored. Absent for every other book, including Rudolph. */
  mobilePages?: BookPage[];
};

export type BookListItem = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  author: string;
  date: string;
  cover: string;
  coverUrl: string;
  pdfUrl: string;
  /** Pixel size of the shelf picture, so the card can hold its shape before the file arrives. */
  coverWidth?: number;
  coverHeight?: number;
  color: string;
  sortOrder: number;
  hidden: boolean;
  published: boolean;
  archived: boolean;
  audience: BookAudience;
  pageCount: number;
  pageBackground: string;
  pageTexture: string;
  spreadBackground: string;
  textFont: string;
  textColor: string;
  coverLayout: PageLayout;
};

export type PlayerSetup = {
  appName: string;
  theme: string;
  credits: string;
  copyright: string;
  collectionCover: string;
  collectionCoverUrl: string;
  logo: string;
  logoUrl: string;
  favicon: string;
  faviconUrl: string;
  footerImage: string;
  footerImageUrl: string;
  collectionColor: string;
};

export type Curator = {
  firstName: string;
  lastName: string;
  email: string;
};

export type CuratorRecord = Curator & {
  passwordHash: string;
};
