export type AcadYear = {
  ay: `${number}/${number}`;
  semester: "1" | "2";
};

export const CurrentAcadYear: AcadYear = {
  // ay: "25/26",
  // semester: "2",
  // ay: "26/27",
  // semester: "1",
  ay: "26/27",
  semester: "2",
};
