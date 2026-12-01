import PDFViewer from '@/components/PDFViewer';

export default function ProjectB() {
  return (
    <PDFViewer
      title="墙"
      description=""
      doc={{ dir: '/docs/qiang', pages: 11, widths: [1200, 2400], aspect: [2400, 1200] }}
      

    />
  );
}