import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak, Table, TableRow, TableCell, WidthType, BorderStyle } from 'docx';
import * as fs from 'fs-extra';
import * as path from 'path';

export class WordDocumentGenerator {
  private document: Document;

  constructor() {
    this.document = new Document({
      creator: "CV Raman Voice Bot Project",
      title: "C.V. Raman Interactive Voice Bot - Project Development Report",
      description: "A comprehensive technical report on the development of an AI-powered educational companion",
      styles: {
        paragraphStyles: [
          {
            id: "heading1",
            name: "Heading 1",
            basedOn: "Normal",
            next: "Normal",
            quickFormat: true,
            run: {
              size: 32,
              bold: true,
              color: "2E74B5",
            },
            paragraph: {
              spacing: {
                after: 240,
                before: 480,
              },
            },
          },
          {
            id: "heading2",
            name: "Heading 2",
            basedOn: "Normal",
            next: "Normal",
            quickFormat: true,
            run: {
              size: 28,
              bold: true,
              color: "2E74B5",
            },
            paragraph: {
              spacing: {
                after: 120,
                before: 240,
              },
            },
          },
          {
            id: "heading3",
            name: "Heading 3",
            basedOn: "Normal",
            next: "Normal",
            quickFormat: true,
            run: {
              size: 24,
              bold: true,
              color: "365F91",
            },
            paragraph: {
              spacing: {
                after: 120,
                before: 120,
              },
            },
          },
          {
            id: "code",
            name: "Code",
            basedOn: "Normal",
            next: "Normal",
            run: {
              font: "Consolas",
              size: 20,
              color: "333333",
            },
            paragraph: {
              spacing: {
                after: 120,
                before: 120,
              },
              indent: {
                left: 720,
              },
            },
          },
        ],
      },
      sections: [],
    });
  }

  private createTitlePage(): Paragraph[] {
    return [
      new Paragraph({
        children: [
          new TextRun({
            text: "C.V. Raman Interactive Voice Bot",
            size: 48,
            bold: true,
            color: "2E74B5",
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: "An AI-Powered Educational Companion",
            size: 36,
            italic: true,
            color: "365F91",
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 480 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: "Project Development Report",
            size: 32,
            bold: true,
            color: "333333",
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 960 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: "Full-Stack TypeScript Application with AI Integration",
            size: 24,
            color: "666666",
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: `Generated on ${new Date().toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}`,
            size: 20,
            color: "888888",
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 480 },
      }),
    ];
  }

  private createTableOfContents(): Paragraph[] {
    const tocItems = [
      "1. Title and Objective",
      "2. Technology Stack",
      "3. Development Workflow", 
      "4. Key Features",
      "5. Challenges Faced",
      "6. Screenshots",
      "7. Conclusion",
      "8. Appendices",
    ];

    return [
      new Paragraph({
        children: [
          new TextRun({
            text: "Table of Contents",
            size: 32,
            bold: true,
            color: "2E74B5",
          }),
        ],
        spacing: { after: 240 },
      }),
      ...tocItems.map(item => 
        new Paragraph({
          children: [
            new TextRun({
              text: item,
              size: 22,
              color: "333333",
            }),
          ],
          spacing: { after: 120 },
          indent: { left: 360 },
        })
      ),
    ];
  }

  private parseMarkdownContent(markdownContent: string): Paragraph[] {
    const lines = markdownContent.split('\n');
    const paragraphs: Paragraph[] = [];
    let currentCodeBlock: string[] = [];
    let inCodeBlock = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Handle code blocks
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          // End of code block
          if (currentCodeBlock.length > 0) {
            paragraphs.push(
              new Paragraph({
                children: [
                  new TextRun({
                    text: currentCodeBlock.join('\n'),
                    font: "Consolas",
                    size: 18,
                    color: "333333",
                  }),
                ],
                spacing: { after: 120, before: 120 },
                indent: { left: 720 },
                style: "code",
              })
            );
          }
          currentCodeBlock = [];
          inCodeBlock = false;
        } else {
          // Start of code block
          inCodeBlock = true;
        }
        continue;
      }

      if (inCodeBlock) {
        currentCodeBlock.push(line);
        continue;
      }

      // Handle headings
      if (line.startsWith('# ')) {
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line.substring(2),
                size: 32,
                bold: true,
                color: "2E74B5",
              }),
            ],
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 240, before: 480 },
          })
        );
      } else if (line.startsWith('## ')) {
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line.substring(3),
                size: 28,
                bold: true,
                color: "2E74B5",
              }),
            ],
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 120, before: 240 },
          })
        );
      } else if (line.startsWith('### ')) {
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line.substring(4),
                size: 24,
                bold: true,
                color: "365F91",
              }),
            ],
            heading: HeadingLevel.HEADING_3,
            spacing: { after: 120, before: 120 },
          })
        );
      } else if (line.startsWith('#### ')) {
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line.substring(5),
                size: 22,
                bold: true,
                color: "4F81BD",
              }),
            ],
            spacing: { after: 120, before: 120 },
          })
        );
      } else if (line.trim() === '') {
        // Empty line - add spacing
        paragraphs.push(
          new Paragraph({
            children: [new TextRun({ text: "" })],
            spacing: { after: 120 },
          })
        );
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        // Bullet points
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `• ${line.substring(2)}`,
                size: 22,
                color: "333333",
              }),
            ],
            spacing: { after: 80 },
            indent: { left: 360 },
          })
        );
      } else if (line.match(/^\d+\. /)) {
        // Numbered lists
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line,
                size: 22,
                color: "333333",
              }),
            ],
            spacing: { after: 80 },
            indent: { left: 360 },
          })
        );
      } else if (line.startsWith('**') && line.endsWith('**')) {
        // Bold paragraphs
        paragraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: line.substring(2, line.length - 2),
                size: 22,
                bold: true,
                color: "333333",
              }),
            ],
            spacing: { after: 120 },
          })
        );
      } else if (line.trim().length > 0) {
        // Regular paragraphs
        const children: TextRun[] = [];
        
        // Handle inline formatting
        const parts = line.split(/(\*\*.*?\*\*|`.*?`)/);
        
        for (const part of parts) {
          if (part.startsWith('**') && part.endsWith('**')) {
            children.push(
              new TextRun({
                text: part.substring(2, part.length - 2),
                bold: true,
                size: 22,
                color: "333333",
              })
            );
          } else if (part.startsWith('`') && part.endsWith('`')) {
            children.push(
              new TextRun({
                text: part.substring(1, part.length - 1),
                font: "Consolas",
                size: 20,
                color: "666666",
              })
            );
          } else if (part.trim()) {
            children.push(
              new TextRun({
                text: part,
                size: 22,
                color: "333333",
              })
            );
          }
        }

        if (children.length > 0) {
          paragraphs.push(
            new Paragraph({
              children,
              spacing: { after: 120 },
            })
          );
        }
      }
    }

    return paragraphs;
  }

  async generateWordDocument(): Promise<Buffer> {
    try {
      // Read the markdown content
      const markdownPath = path.join(process.cwd(), 'PROJECT_REPORT.md');
      const markdownContent = await fs.readFile(markdownPath, 'utf-8');

      // Create document sections
      const titlePage = this.createTitlePage();
      const tableOfContents = this.createTableOfContents();
      const contentParagraphs = this.parseMarkdownContent(markdownContent);

      // Add all content to document
      this.document = new Document({
        creator: "CV Raman Voice Bot Project",
        title: "C.V. Raman Interactive Voice Bot - Project Development Report",
        description: "A comprehensive technical report on the development of an AI-powered educational companion",
        styles: {
          paragraphStyles: [
            {
              id: "Normal",
              name: "Normal",
              run: {
                font: "Calibri",
                size: 22,
                color: "333333",
              },
              paragraph: {
                spacing: {
                  line: 276,
                  after: 120,
                },
              },
            },
          ],
        },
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
              ...tableOfContents,
              new Paragraph({
                children: [new PageBreak()],
              }),
              ...contentParagraphs,
            ],
          },
        ],
      });

      // Generate the document buffer
      const buffer = await Packer.toBuffer(this.document);
      return buffer;

    } catch (error) {
      console.error('Error generating Word document:', error);
      throw new Error(`Failed to generate Word document: ${error.message}`);
    }
  }
}