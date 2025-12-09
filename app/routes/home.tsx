import { useState, useCallback, useEffect } from "react";
import type { Route } from "./+types/home";
import { SignatureCanvas } from "../components/SignatureCanvas";
import {
  addSignatureToPdf,
  type SignaturePosition,
} from "../utils/pdfUtils";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "PDF サイン" },
    { name: "description", content: "PDFに手書きサインを追加" },
  ];
}

// 固定のPDFファイル
const PDF_PATH = "/LINE_Creators_Market_License_Agreement_JA.d68220c6f84e1b033f773360564d7e06.pdf";

// 固定の位置設定
const NAME_POSITION = { x: 304, y: 706 };
const STAMP_POSITION = { x: 473, y: 688 };

export default function Home() {
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [nameSignatureDataUrl, setNameSignatureDataUrl] = useState<string | null>(null);
  const [stampSignatureDataUrl, setStampSignatureDataUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // 固定PDFを読み込み
  useEffect(() => {
    const loadPdf = async () => {
      try {
        const response = await fetch(PDF_PATH);
        const bytes = await response.arrayBuffer();
        setPdfBytes(bytes);
      } catch (error) {
        console.error("PDF読み込みエラー:", error);
        alert("PDFの読み込みに失敗しました");
      } finally {
        setIsLoading(false);
      }
    };
    loadPdf();
  }, []);

  const handleDownload = useCallback(async () => {
    if (!pdfBytes) {
      alert("PDFを読み込み中です。少々お待ちください。");
      return;
    }

    if (!nameSignatureDataUrl && !stampSignatureDataUrl) {
      alert("名前またはハンコを描いてください");
      return;
    }

    setIsProcessing(true);

    try {
      let currentPdfBytes: ArrayBuffer = pdfBytes;

      if (nameSignatureDataUrl) {
        const position: SignaturePosition = {
          x: NAME_POSITION.x,
          y: NAME_POSITION.y,
          width: 150,
          height: 50,
          page: 0,
        };
        const result = await addSignatureToPdf(
          currentPdfBytes,
          nameSignatureDataUrl,
          position
        );
        currentPdfBytes = result.buffer;
      }

      if (stampSignatureDataUrl) {
        const position: SignaturePosition = {
          x: STAMP_POSITION.x,
          y: STAMP_POSITION.y,
          width: 60,
          height: 60,
          page: 0,
        };
        const result = await addSignatureToPdf(
          currentPdfBytes,
          stampSignatureDataUrl,
          position
        );
        currentPdfBytes = result.buffer;
      }

      const blob = new Blob([currentPdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "LINE_Creators_Market_License_Agreement_signed.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("PDF処理エラー:", error);
      alert("PDFの処理中にエラーが発生しました");
    } finally {
      setIsProcessing(false);
    }
  }, [pdfBytes, nameSignatureDataUrl, stampSignatureDataUrl]);

  const canDownload = pdfBytes && (nameSignatureDataUrl || stampSignatureDataUrl);

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm py-4 px-4">
        <h1 className="text-xl font-bold text-gray-800 text-center">
          PDF サイン
        </h1>
      </header>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <span className="text-gray-500">読み込み中...</span>
        </div>
      ) : (
        <div className="p-4 space-y-4">
          <section className="bg-white rounded-xl shadow p-4">
            <h2 className="text-lg font-semibold text-gray-700 mb-2">
              1. 名前を書く
            </h2>
            <p className="text-xs text-gray-500 mb-2">
              黒色で名前を書いてください
            </p>
            <SignatureCanvas
              width={320}
              height={80}
              strokeColor="#000"
              onSignatureChange={setNameSignatureDataUrl}
            />
            {nameSignatureDataUrl && (
              <p className="mt-2 text-xs text-green-600">名前が描かれました</p>
            )}
          </section>

          <section className="bg-white rounded-xl shadow p-4">
            <h2 className="text-lg font-semibold text-gray-700 mb-2">
              2. ハンコを描く
            </h2>
            <p className="text-xs text-gray-500 mb-2">
              赤色でハンコを描いてください
            </p>
            <div className="flex justify-center">
              <SignatureCanvas
                width={120}
                height={120}
                strokeColor="#c00"
                onSignatureChange={setStampSignatureDataUrl}
              />
            </div>
            {stampSignatureDataUrl && (
              <p className="mt-2 text-xs text-green-600 text-center">ハンコが描かれました</p>
            )}
          </section>

          <button
            onClick={handleDownload}
            disabled={!canDownload || isProcessing}
            className="w-full py-4 bg-blue-600 text-white font-bold text-lg rounded-xl shadow-lg active:bg-blue-700 disabled:bg-gray-400 disabled:shadow-none transition-colors"
          >
            {isProcessing ? "処理中..." : "ダウンロード"}
          </button>

          {!canDownload && (
            <p className="text-center text-xs text-gray-500">
              名前またはハンコを描いてください
            </p>
          )}
        </div>
      )}
    </div>
  );
}
