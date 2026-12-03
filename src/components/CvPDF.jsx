import jsPDF from "jspdf";

const COLORS = {
  navy: [23, 45, 73],
  muted: [82, 103, 125],
  text: [48, 59, 73],
  line: [205, 213, 222],
};

const PAGE = {
  width: 210,
  height: 297,
  margin: 18,
};

async function loadFont(doc, url, fontName, style) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Kunde inte ladda typsnitt: ${url}`);
  }

  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let binary = "";
  const chunkSize = 8192;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }

  const base64 = btoa(binary);
  const fileName = `${fontName}-${style}.ttf`;

  doc.addFileToVFS(fileName, base64);
  doc.addFont(fileName, fontName, style);
}

function createCVPdf(cv, language, candidate = {}) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const margin = PAGE.margin;
  const contentWidth = PAGE.width - margin * 2;
  let y = 20;

  const isEnglish = language === "english";

  const labels = isEnglish
    ? {
        profile: "PROFESSIONAL PROFILE",
        experience: "WORK EXPERIENCE",
        education: "EDUCATION",
        technical: "TECHNICAL SKILLS",
        personal: "PERSONAL COMPETENCIES",
        languages: "LANGUAGES",
      }
    : {
        profile: "PROFIL",
        experience: "ARBETSERFARENHET",
        education: "UTBILDNING",
        technical: "TEKNISKA KOMPETENSER",
        personal: "PERSONLIGA KOMPETENSER",
        languages: "SPRÅK",
      };

  function setFont(style = "normal", size = 10) {
    doc.setFont("NotoSans", style);
    doc.setFontSize(size);
  }

  function addPageIfNeeded(requiredHeight = 15) {
    if (y + requiredHeight > PAGE.height - 18) {
      doc.addPage();
      y = 20;
    }
  }

  function addParagraph(text, options = {}) {
    if (!text) return;

    const {
      size = 10,
      color = COLORS.text,
      bold = false,
      indent = 0,
      lineHeight = 5,
    } = options;

    setFont(bold ? "bold" : "normal", size);
    doc.setTextColor(...color);

    const lines = doc.splitTextToSize(String(text), contentWidth - indent);

    for (const line of lines) {
      addPageIfNeeded(lineHeight);

      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
  }

  function addSection(title) {
    addPageIfNeeded(17);

    y += 5;

    setFont("bold", 10);
    doc.setTextColor(...COLORS.navy);
    doc.text(title, margin, y);

    y += 2;

    doc.setDrawColor(...COLORS.line);
    doc.setLineWidth(0.3);
    doc.line(margin, y, PAGE.width - margin, y);

    y += 6;
  }

  function addBullet(text) {
    if (!text) return;

    setFont("normal", 9.5);
    doc.setTextColor(...COLORS.text);

    const lines = doc.splitTextToSize(String(text), contentWidth - 8);

    for (let i = 0; i < lines.length; i++) {
      addPageIfNeeded(5);

      if (i === 0) {
        doc.text("•", margin + 2, y);
      }

      doc.text(lines[i], margin + 7, y);
      y += 5;
    }
  }

  function addItemHeading(title, subtitle) {
    addPageIfNeeded(15);

    setFont("bold", 10);
    doc.setTextColor(...COLORS.text);

    const lines = doc.splitTextToSize(String(title || ""), contentWidth);

    for (const line of lines) {
      addPageIfNeeded(5);
      doc.text(line, margin, y);
      y += 5;
    }

    if (subtitle) {
      setFont("normal", 9);
      doc.setTextColor(...COLORS.muted);

      const subtitleLines = doc.splitTextToSize(String(subtitle), contentWidth);

      for (const line of subtitleLines) {
        addPageIfNeeded(4.5);
        doc.text(line, margin, y);
        y += 4.5;
      }
    }

    y += 2;
  }

  // HEADER
  const name = candidate.name || "";
  const contact = [candidate.email, candidate.phone, candidate.location]
    .filter(Boolean)
    .join("  |  ");

  if (name) {
    setFont("bold", 21);
    doc.setTextColor(...COLORS.navy);

    const nameLines = doc.splitTextToSize(name, contentWidth);

    for (const line of nameLines) {
      addPageIfNeeded(10);
      doc.text(line, margin, y);
      y += 10;
    }
  } else {
    setFont("bold", 20);
    doc.setTextColor(...COLORS.navy);
    doc.text(isEnglish ? "CURRICULUM VITAE" : "CV", margin, y);
    y += 10;
  }

  if (cv.title) {
    setFont("bold", 12);
    doc.setTextColor(...COLORS.muted);

    const titleLines = doc.splitTextToSize(cv.title, contentWidth);

    for (const line of titleLines) {
      addPageIfNeeded(6);
      doc.text(line, margin, y);
      y += 6;
    }
  }

  if (contact) {
    y += 2;
    addParagraph(contact, {
      size: 8.5,
      color: COLORS.muted,
    });
  }

  y += 3;

  doc.setDrawColor(...COLORS.navy);
  doc.setLineWidth(0.7);
  doc.line(margin, y, PAGE.width - margin, y);

  y += 5;

  // PROFILE
  if (cv.profile) {
    addSection(labels.profile);
    addParagraph(cv.profile, {
      size: 9.5,
      lineHeight: 5,
    });
  }

  // WORK EXPERIENCE
  if (cv.workExperience?.length) {
    addSection(labels.experience);

    cv.workExperience.forEach((job) => {
      const heading = [job.jobTitle, job.employer].filter(Boolean).join(" – ");

      addItemHeading(heading, job.duration);

      if (job.responsibilities) {
        addParagraph(job.responsibilities, {
          size: 9.5,
          lineHeight: 5,
        });
      }

      y += 4;
    });
  }

  // EDUCATION
  if (cv.education?.length) {
    addSection(labels.education);

    cv.education.forEach((item) => {
      const heading = item.degree || item.education_name;
      const subtitle = [
        item.school,
        item.completionYear || item.completion_year,
      ]
        .filter(Boolean)
        .join(" · ");

      addItemHeading(heading, subtitle);
    });
  }

  // TECHNICAL SKILLS
  if (cv.technicalSkills?.length) {
    addSection(labels.technical);

    cv.technicalSkills.forEach((skill) => {
      addBullet(skill);
    });

    y += 2;
  }

  // PERSONAL COMPETENCIES
  if (cv.personalCompetencies?.length) {
    addSection(labels.personal);

    cv.personalCompetencies.forEach((skill) => {
      addBullet(skill);
    });

    y += 2;
  }

  // LANGUAGES
  if (cv.languages?.length) {
    addSection(labels.languages);

    cv.languages.forEach((item) => {
      const proficiency =
        item.proficiency != null ? ` (${item.proficiency}/5)` : "";

      addBullet(`${item.language}${proficiency}`);
    });
  }

  // PAGE NUMBERS
  const pageCount = doc.getNumberOfPages();

  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);

    setFont("normal", 8);
    doc.setTextColor(...COLORS.muted);

    doc.text(`${page} / ${pageCount}`, PAGE.width - margin, PAGE.height - 9, {
      align: "right",
    });
  }

  return doc;
}

export async function downloadCV(cv, language, candidate = {}) {
  if (!cv) {
    throw new Error("CV-data saknas.");
  }

  const doc = createCVPdf(cv, language, candidate);

  await loadFont(doc, "/fonts/NotoSans-Regular.ttf", "NotoSans", "normal");

  await loadFont(doc, "/fonts/NotoSans-Bold.ttf", "NotoSans", "bold");

  // Skapa filen efter att typsnitten registrerats.
  const finalDoc = createCVPdf(cv, language, candidate);

  const fileName = language === "english" ? "CV_English.pdf" : "CV_Svenska.pdf";

  finalDoc.save(fileName);
}
