const miAward = require("./awards.data.js").find((award) => award.id === "mi-fy2023");

module.exports = [
  {
    jaTitle: "医療AI",
    enTitle: "Medical Imaging AI",
    periodJa: "2020年10月–2022年9月",
    periodEn: "Oct. 2020 – Sept. 2022",
    jaDescription:
      "NHO肥前精神医療センターとの共同研究で、3D脳MRI画像を用いた多疾患分類・可視化技術を開発。",
    enDescription:
      "Developed a 3D-CNN-based method for multi-disease classification and visualization from brain MRI images.",
    jaHighlights: [
      "対象: 統合失調症・アルツハイマー病・健常者の3クラス分類",
      "精度: 96.5%",
      "成果: 電子情報通信学会 医用画像研究会(MI)で発表",
      `受賞: ${miAward.jaTitle}（${miAward.jaNote}）`
    ],
    enHighlights: [
      "Task: 3-class classification of schizophrenia, Alzheimer’s disease, and healthy controls",
      "Accuracy: 96.5%",
      "Presented at the IEICE Medical Imaging Research Meeting (MI)",
      `Received the ${miAward.enTitle}; 3 selected out of 66 presentations`
    ],
    labels: [
      { type: "award", ja: "受賞", en: "Award" },
      { type: "reviewed", ja: "国内会議発表", en: "Domestic Conference Presentation" }
    ],
    figure: {
      src: "/assets/images/medical-ai-framework.png",
      altJa: "3D脳MRI画像を用いた多疾患分類と可視化の研究フレームワーク",
      altEn: "Research framework for multi-disease classification and visualization using 3D brain MRI images",
      captionJa:
        "3D脳MRI画像を用いた多疾患分類と可視化の研究フレームワーク",
      captionEn:
        "Framework for multi-disease classification from 3D brain MRI images."
    }
  }
];
