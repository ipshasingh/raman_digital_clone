import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak } from 'docx';
import { readFileSync } from 'fs';
import { join } from 'path';

export class WordDocumentGenerator {
  async generateWordDocument(): Promise<Buffer> {
    try {
      // Read the markdown report
      const reportPath = join(process.cwd(), 'PROJECT_REPORT.md');
      const markdownContent = readFileSync(reportPath, 'utf-8');

      // Create title page
      const titlePage = [
        new Paragraph({
          children: [
            new TextRun({
              text: "C.V. RAMAN INTERACTIVE VOICE BOT",
              bold: true,
              size: 36,
              color: "2E74B5",
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "Project Development Report",
              size: 28,
              color: "666666",
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 800 },
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: "An AI-Powered Educational Companion",
              size: 24,
              italics: true,
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: `Generated on: ${new Date().toLocaleDateString()}`,
              size: 20,
              color: "999999",
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
        }),
      ];

      // Parse markdown content
      const contentParagraphs = this.parseMarkdown(markdownContent);

      // Create the document
      const document = new Document({
        creator: "CV Raman Voice Bot Project",
        title: "C.V. Raman Interactive Voice Bot - Project Development Report",
        description: "A comprehensive technical report on the development of an AI-powered educational companion",
        sections: [
          {
            properties: {
              page: {
                margin: {
                  top: 1440,
                  right: 1440,
                  bottom: 1440,
                  left: 1440,
                },
              },
            },
            children: [
              ...titlePage,
              new Paragraph({
                children: [new PageBreak()],
              }),
              ...contentParagraphs,
            ],
          },
        ],
      });

      // Generate and return the document buffer
      return await Packer.toBuffer(document);

    } catch (error: any) {
      console.error('Error generating Word document:', error);
      throw new Error(`Failed to generate Word document: ${error.message}`);
    }
  }

  private parseMarkdown(markdownContent: string): Paragraph[] {
    const lines = markdownContent.split('\n');
    const paragraphs: Paragraph[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line === '') {
        paragraphs.push(new Paragraph({
          children: [new TextRun({ text: "" })],
          spacing: { after: 120 },
        }));
        continue;
      }
      
      // Handle headings
      if (line.startsWith('# ')) {
        paragraphs.push(new Paragraph({
          children: [
            new TextRun({
              text: line.substring(2),
              bold: true,
              size: 32,
              color: "2E74B5",
            }),
          ],
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 400, after: 200 },
        }));
      } else if (line.startsWith('## ')) {
        paragraphs.push(new Paragraph({
          children: [
            new TextRun({
              text: line.substring(3),
              bold: true,
              size: 28,
              color: "2E74B5",
            }),
          ],
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 300, after: 150 },
        }));
      } else if (line.startsWith('### ')) {
        paragraphs.push(new Paragraph({
          children: [
            new TextRun({
              text: line.substring(4),
              bold: true,
              size: 24,
              color: "2E74B5",
            }),
          ],
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 200, after: 120 },
        }));
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        // Handle bullet points
        paragraphs.push(new Paragraph({
          children: [
            new TextRun({
              text: `• ${line.substring(2)}`,
              size: 22,
            }),
          ],
          spacing: { after: 80 },
          indent: { left: 360 },
        }));
      } else if (line.startsWith('**') && line.endsWith('**')) {
        // Handle bold text
        paragraphs.push(new Paragraph({
          children: [
            new TextRun({
              text: line.substring(2, line.length - 2),
              bold: true,
              size: 22,
            }),
          ],
          spacing: { after: 120 },
        }));
      } else if (line.startsWith('```')) {
        // Handle code blocks
        const codeLines: string[] = [];
        i++; // Skip the opening ```
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        
        paragraphs.push(new Paragraph({
          children: [
            new TextRun({
              text: codeLines.join('\n'),
              font: "Courier New",
              size: 20,
              color: "666666",
            }),
          ],
          spacing: { before: 120, after: 120 },
          indent: { left: 360 },
        }));
      } else {
        // Regular paragraph
        paragraphs.push(new Paragraph({
          children: [
            new TextRun({
              text: line,
              size: 22,
            }),
          ],
          spacing: { after: 120 },
        }));
      }
    }
    
    return paragraphs;
  }
}