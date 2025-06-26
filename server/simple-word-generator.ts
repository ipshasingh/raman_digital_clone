import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { readFileSync } from 'fs';
import { join } from 'path';

export class SimpleWordGenerator {
  async generateReport(): Promise<Buffer> {
    try {
      const reportPath = join(process.cwd(), 'PROJECT_REPORT.md');
      const content = readFileSync(reportPath, 'utf-8');
      
      const document = new Document({
        sections: [{
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: "C.V. RAMAN INTERACTIVE VOICE BOT",
                  bold: true,
                  size: 36,
                  color: "2E74B5"
                })
              ],
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 }
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: "Project Development Report",
                  size: 28,
                  color: "666666"
                })
              ],
              alignment: AlignmentType.CENTER,
              spacing: { after: 800 }
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `Generated on: ${new Date().toLocaleDateString()}`,
                  size: 20,
                  color: "999999"
                })
              ],
              alignment: AlignmentType.CENTER,
              spacing: { after: 600 }
            }),
            ...this.convertMarkdownToParagraphs(content)
          ]
        }]
      });

      return await Packer.toBuffer(document);
    } catch (error) {
      console.error('Word generation error:', error);
      throw error;
    }
  }

  private convertMarkdownToParagraphs(markdown: string): Paragraph[] {
    const lines = markdown.split('\n');
    const paragraphs: Paragraph[] = [];
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      if (!trimmedLine) {
        paragraphs.push(new Paragraph({ children: [new TextRun({ text: "" })] }));
        continue;
      }
      
      if (trimmedLine.startsWith('# ')) {
        paragraphs.push(new Paragraph({
          children: [new TextRun({ text: trimmedLine.substring(2), bold: true, size: 32, color: "2E74B5" })],
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 400, after: 200 }
        }));
      } else if (trimmedLine.startsWith('## ')) {
        paragraphs.push(new Paragraph({
          children: [new TextRun({ text: trimmedLine.substring(3), bold: true, size: 28, color: "2E74B5" })],
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 300, after: 150 }
        }));
      } else if (trimmedLine.startsWith('### ')) {
        paragraphs.push(new Paragraph({
          children: [new TextRun({ text: trimmedLine.substring(4), bold: true, size: 24, color: "2E74B5" })],
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 200, after: 120 }
        }));
      } else if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
        paragraphs.push(new Paragraph({
          children: [new TextRun({ text: `• ${trimmedLine.substring(2)}`, size: 22 })],
          spacing: { after: 80 },
          indent: { left: 360 }
        }));
      } else {
        paragraphs.push(new Paragraph({
          children: [new TextRun({ text: trimmedLine, size: 22 })],
          spacing: { after: 120 }
        }));
      }
    }
    
    return paragraphs;
  }
}