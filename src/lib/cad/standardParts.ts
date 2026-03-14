export interface StandardPart {
  id: string;
  category: "bolt" | "nut" | "bearing" | "washer";
  code: string;
  description: string;
}

export const standardPartsLibrary: StandardPart[] = [
  { id: "sp-1", category: "bolt", code: "ISO-4762-M8x30", description: "Socket head cap screw" },
  { id: "sp-2", category: "nut", code: "ISO-4032-M8", description: "Hex nut" },
  { id: "sp-3", category: "bearing", code: "6204-2RS", description: "Deep groove ball bearing" },
  { id: "sp-4", category: "washer", code: "ISO-7089-M8", description: "Flat washer" },
];
