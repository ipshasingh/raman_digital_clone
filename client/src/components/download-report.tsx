import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, FileText, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function DownloadReport() {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    setIsDownloading(true);
    
    try {
      const response = await fetch('/api/download/report');
      
      if (!response.ok) {
        throw new Error('Failed to generate report');
      }

      // Get the blob from the response
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Get filename from response headers or use default
      const contentDisposition = response.headers.get('content-disposition');
      let filename = `CV_Raman_Voice_Bot_Report_${new Date().toISOString().split('T')[0]}.docx`;
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }
      
      link.download = filename;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Download Complete",
        description: "Project report has been downloaded successfully",
      });
      
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download the project report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Project Report
        </CardTitle>
        <CardDescription>
          Download the comprehensive technical report as a Word document
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="text-sm text-muted-foreground">
            <p>The report includes:</p>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>Technology stack overview</li>
              <li>Development workflow details</li>
              <li>Key features documentation</li>
              <li>Technical challenges and solutions</li>
              <li>Code examples and implementation</li>
              <li>Performance metrics and analysis</li>
            </ul>
          </div>
          
          <Button 
            onClick={handleDownload} 
            disabled={isDownloading}
            className="w-full"
            size="lg"
          >
            {isDownloading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating Document...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Download Report (.docx)
              </>
            )}
          </Button>
          
          <p className="text-xs text-muted-foreground text-center">
            File size: ~2-3 MB | Format: Microsoft Word (.docx)
          </p>
        </div>
      </CardContent>
    </Card>
  );
}