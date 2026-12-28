module.exports = {
  // Shared by the home page, metadata and OGP generator.
  focusAreas: ["Computer Vision", "Machine Learning", "Object Detection", "Remote Sensing"],
  // Current research focus, rendered on both overview pages.
  researchSummary: {
    ja: "リモートセンシング画像の物体検出を中心に、マルチスケール特徴表現と深層学習に基づく検出モデルの研究に取り組んでいます。",
    en: "My research focuses on object detection in remote sensing images, particularly multi-scale feature refinement and deep learning-based detection."
  },
  // Reference a publication ID from publications.data.js.
  featuredPublicationId: "acfi-detr-2026",
  // Used both for the visible profile buttons and schema.org Person.sameAs.
  links: [
    {
      label: "LinkedIn",
      ariaLabel: "LinkedIn",
      className: "btn-linkedin",
      url: "https://www.linkedin.com/in/daisuke-hayashi/"
    },
    {
      label: "Google Scholar",
      ariaLabel: "Google Scholar",
      className: "btn-social wide",
      url: "https://scholar.google.com/citations?hl=ja&user=mHRLTWoAAAAJ"
    },
    {
      label: "ORCID iD",
      ariaLabel: "ORCID iD",
      className: "btn-social wide btn-orcid",
      url: "https://orcid.org/0009-0002-1538-2171"
    }
  ],
  // Shared by the overview, career page and structured metadata.
  affiliations: [
    {
      label: "PRIMARY AFFILIATION",
      since: "2020.04",
      jaTitle: "株式会社日立製作所 研究開発グループ",
      enTitle: "Research & Development Group, Hitachi, Ltd.",
      schemaType: "Organization",
      schemaName: "Hitachi, Ltd."
    },
    {
      label: "ACADEMIC PROGRAM",
      since: "2026.04",
      jaTitle: "京都大学 博士後期課程（数理・情報科学）",
      enTitle: "Ph.D. Student, Kyoto University (Mathematical & Information Science)",
      jaDetail: "大学院人間・環境学研究科",
      enDetail: "Graduate School of Human and Environmental Studies",
      schemaType: "CollegeOrUniversity",
      schemaName: "Kyoto University"
    }
  ]
};
