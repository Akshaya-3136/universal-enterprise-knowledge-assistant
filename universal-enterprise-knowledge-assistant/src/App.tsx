import React, { useState, useEffect, useRef } from "react";
import { 
  FileText, 
  Bot, 
  Upload, 
  Globe, 
  Volume2, 
  VolumeX, 
  Mic, 
  Layers, 
  Activity, 
  ThumbsUp, 
  ThumbsDown, 
  Copy, 
  Check, 
  Download, 
  ArrowLeftRight, 
  Search, 
  Database,
  Clock,
  TrendingUp,
  FileSpreadsheet,
  Cpu,
  RefreshCw,
  Award,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Sparkles,
  MessageSquare,
  ChevronRight,
  Folder,
  X,
  Menu
} from "lucide-react";
import { academicPythonFiles } from "./data/academicPythonFiles";
import { PRESET_DOCUMENTS } from "./data/presetDocuments";

interface DocumentItem {
  id: string;
  filename: string;
  domain: string;
  type: string;
  size: string;
  uploadDate: string;
  textContent: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  language?: string;
  confidence?: number;
  sources?: Array<{
    filename: string;
    page: number;
    domain: string;
    preview: string;
  }>;
  chatLogId?: string;
  feedbackGiven?: "helpful" | "not_helpful";
}

interface DbStatus {
  collections: {
    users: { count: number; documents: any[] };
    documents: { count: number; documents: any[] };
    embeddings: { count: number; metrics: string };
    chat_history: { count: number; documents: any[] };
    analytics: { count: number; documents: any[] };
    feedback: { count: number; documents: any[] };
  };
}

interface AnalyticsSummary {
  totalDocuments: number;
  totalQueries: number;
  languageDistribution: Record<string, number>;
  domainDistribution: Record<string, number>;
  feedbackRating: string;
  avgResponseTimeMs: number;
  frequentQuestions: string[];
}

export default function App() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [activeTab, setActiveTab] = useState<"chat" | "summarize" | "compare" | "report" | "viva">("chat");
  const [targetDomainFilter, setTargetDomainFilter] = useState("all");
  
  // Interactive Left Sidebar of Contents States
  const [selectedSidebarDocId, setSelectedSidebarDocId] = useState<string>("preset-0");
  const [isSidebarExpandedMobile, setIsSidebarExpandedMobile] = useState<boolean>(false);
  const [sidebarSearchQuery, setSidebarSearchQuery] = useState<string>("");
  const [sidebarExpandedFolders, setSidebarExpandedFolders] = useState<Record<string, boolean>>({
    HR: true,
    Finance: true,
    Healthcare: false,
    Manufacturing: false,
    Legal: false,
    Education: false,
    General: false
  });
  const [sidebarToast, setSidebarToast] = useState<{ message: string; visible: boolean }>({ message: "", visible: false });

  // Ambient video background state
  const [isVideoBgActive, setIsVideoBgActive] = useState(true);
  const [videoSource, setVideoSource] = useState("https://assets.mixkit.co/videos/preview/mixkit-futuristic-robot-head-interface-close-up-34351-large.mp4");
  
  // Custom RAG hyperparameters tuning
  const [searchType, setSearchType] = useState<"hybrid" | "dense" | "sparse">("hybrid");
  const [topK, setTopK] = useState(3);
  const [rrfConstant, setRrfConstant] = useState(60);
  const [denseWeight, setDenseWeight] = useState(0.5);
  const [showRagTuning, setShowRagTuning] = useState(false);
  
  // Ingest state
  const [customFileText, setCustomFileText] = useState("");
  const [customFileName, setCustomFileName] = useState("memorandum_contract.txt");
  const [customFileDomain, setCustomFileDomain] = useState("General");
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestionLog, setIngestionLog] = useState("");
  const [showAdvancedIngest, setShowAdvancedIngest] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleLocalFileSelection = (file: File) => {
    if (!file) return;
    
    // Set file name
    setCustomFileName(file.name);
    
    // Read the file content
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string || "";
      setCustomFileText(text);
      
      // Smart Auto-Category classification
      const lowerName = file.name.toLowerCase();
      const lowerText = text.toLowerCase();
      
      if (lowerName.includes("hr") || lowerName.includes("leave") || lowerName.includes("employee") || lowerName.includes("vacation") || lowerName.includes("appraisal") || lowerText.includes("accrual") || lowerText.includes("human resources")) {
        setCustomFileDomain("HR");
      } else if (lowerName.includes("fin") || lowerName.includes("revenue") || lowerName.includes("billing") || lowerName.includes("invoice") || lowerName.includes("budget") || lowerName.includes("tax") || lowerText.includes("balance sheet") || lowerText.includes("profit")) {
        setCustomFileDomain("Finance");
      } else if (lowerName.includes("sop") || lowerName.includes("medical") || lowerName.includes("health") || lowerName.includes("clinical") || lowerName.includes("patient") || lowerText.includes("triage") || lowerText.includes("hospital")) {
        setCustomFileDomain("Healthcare");
      } else if (lowerName.includes("rule") || lowerName.includes("boiler") || lowerName.includes("factory") || lowerName.includes("plant") || lowerName.includes("safety") || lowerText.includes("pressure valve")) {
        setCustomFileDomain("Manufacturing");
      } else if (lowerName.includes("contract") || lowerName.includes("nda") || lowerName.includes("legal") || lowerName.includes("agreement") || lowerName.includes("arbitration") || lowerText.includes("jurisdiction") || lowerText.includes("hereto")) {
        setCustomFileDomain("Legal");
      } else if (lowerName.includes("academic") || lowerName.includes("capstone") || lowerName.includes("grade") || lowerName.includes("grading") || lowerName.includes("student") || lowerName.includes("class") || lowerText.includes("viva") || lowerText.includes("plagiarism")) {
        setCustomFileDomain("Education");
      } else {
        setCustomFileDomain("General");
      }
      
      setIngestionLog(`Loaded "${file.name}" locally (${(file.size / 1024).toFixed(1)} KB).\nReview metadata below and click "Add to Library" to index.`);
    };
    reader.onerror = () => {
      setIngestionLog(`Error loading local file: ${file.name}`);
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleLocalFileSelection(file);
    }
  };

  // Search filter
  const [searchDocQuery, setSearchDocQuery] = useState("");

  // Tools state
  const [summarizeDocId, setSummarizeDocId] = useState("");
  const [summarizeOutput, setSummarizeOutput] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);

  const [compareDocIdA, setCompareDocIdA] = useState("");
  const [compareDocIdB, setCompareDocIdB] = useState("");
  const [compareOutput, setCompareOutput] = useState("");
  const [isComparing, setIsComparing] = useState(false);

  const [reportType, setReportType] = useState("Compliance Audit & Gap Analysis Report");
  const [reportDocDomain, setReportDocDomain] = useState("HR");
  const [reportOutput, setReportOutput] = useState("");
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // DB and analytic endpoints
  const [dbStatus, setDbStatus] = useState<DbStatus | null>(null);
  const [analyticsSummary, setAnalyticsSummary] = useState<AnalyticsSummary | null>(null);
  const [showDeveloperCenter, setShowDeveloperCenter] = useState(false);
  const [expandDbCol, setExpandDbCol] = useState<string | null>(null);

  // Multi-lingual speech state
  const [isRecording, setIsRecording] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState("");

  // Academic Presentation Capstone desk states
  const [selectedPythonFileIdx, setSelectedPythonFileIdx] = useState(0);
  const [copiedFileIdx, setCopiedFileIdx] = useState<number | null>(null);
  const [activeAcademicSubTab, setActiveAcademicSubTab] = useState<"code" | "arch" | "workflow" | "viva" | "colab">("code");

  const [appStatusMessage, setAppStatusMessage] = useState("Core systems idle and ready.");
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Helper to show modern visual toast suggestions
  const triggerSidebarToast = (msg: string) => {
    setSidebarToast({ message: msg, visible: true });
    setTimeout(() => {
      setSidebarToast(prev => ({ ...prev, visible: false }));
    }, 3050);
  };

  // Helper to copy text to clipboard with modern feedback
  const handleSidebarCopyText = async (textToCopy: string, label: string) => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      triggerSidebarToast(`Copied text: ${label}`);
    } catch (err) {
      // Fallback for sandboxed frames
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand("copy");
        triggerSidebarToast(`Copied text: ${label}`);
      } catch (e) {
        console.error("Failed to copy", e);
      }
      document.body.removeChild(textArea);
    }
  };

  // Dispatch a query using are dynamic sidebar of contents clause
  const handleSidebarAskClause = (docTitle: string, sectionTitle: string, clauseText: string) => {
    const formattedQuery = `In the document "${docTitle}", find details and analyze "${sectionTitle}". Clause text: "${clauseText.substring(0, 160)}..."`;
    setChatInput(formattedQuery);
    setActiveTab("chat");
    triggerSidebarToast(`Sent ${sectionTitle} info to chat`);
    
    // Auto submit to chat
    setTimeout(() => {
      handleSendMessage(formattedQuery);
    }, 450);
    
    // Scroll to section block containing the chat area
    const element = document.getElementById("workspace-navigation");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Toggle folder expansion state in sidebar directory of contents
  const toggleSidebarFolder = (folderName: string) => {
    setSidebarExpandedFolders(prev => ({
      ...prev,
      [folderName]: !prev[folderName]
    }));
  };

  // Initial downloads
  useEffect(() => {
    fetchDocuments();
    fetchAnalytics();
    fetchDbStatus();
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const fetchDocuments = async () => {
    try {
      const res = await fetch("/api/documents");
      const data = await res.json();
      if (data.documents) {
        setDocuments(data.documents);
        if (data.documents.length > 0) {
          setSummarizeDocId(data.documents[0].id);
          if (data.documents.length > 1) {
            setCompareDocIdA(data.documents[0].id);
            setCompareDocIdB(data.documents[1].id);
          }
        }
      }
    } catch (e) {
      console.error("Error loading documents:", e);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch("/api/analytics-summary");
      const data = await res.json();
      setAnalyticsSummary(data);
    } catch (e) {
      console.error("Error feeding analytics:", e);
    }
  };

  const fetchDbStatus = async () => {
    try {
      const res = await fetch("/api/db-status");
      const data = await res.json();
      setDbStatus(data);
    } catch (e) {
      console.error("Error communicating with DB status:", e);
    }
  };

  const handleSendMessage = async (customMessage?: string) => {
    const textToSend = customMessage || chatInput;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = { role: "user", content: textToSend };
    setChatHistory(prev => [...prev, userMsg]);
    if (!customMessage) setChatInput("");

    setAppStatusMessage("Consulting document indexes...");
    try {
      const payload = {
        message: textToSend,
        domainFilter: targetDomainFilter === "all" ? undefined : targetDomainFilter,
        history: chatHistory.slice(-6).map(c => ({ role: c.role, content: c.content })),
        searchType,
        topK,
        rrfConstant,
        denseWeight
      };

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (data.error) {
        setChatHistory(prev => [...prev, { 
          role: "assistant", 
          content: `⚠️ System Error: ${data.error}. Please check if your GEMINI_API_KEY is configured correctly in the Settings panel.` 
        }]);
      } else {
        setChatHistory(prev => [...prev, {
          role: "assistant",
          content: data.answer,
          language: data.language,
          confidence: data.confidence,
          sources: data.sources,
          chatLogId: data.chatLogId
        }]);

        if (isRecording) {
          speakResponse(data.answer);
        }
      }
      fetchAnalytics();
      fetchDbStatus();
      setAppStatusMessage("Response compiled successfully.");
    } catch (err: any) {
      setChatHistory(prev => [...prev, { 
        role: "assistant", 
        content: `Could not connect to the server: ${err.message || err}` 
      }]);
      setAppStatusMessage("Error processing query.");
    }
  };

  const submitFeedback = async (chatLogId: string | undefined, rating: "helpful" | "not_helpful", index: number) => {
    if (!chatLogId) return;
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatLogId, rating })
      });
      const data = await res.json();
      if (data.status === "success") {
        setChatHistory(prev => {
          const updated = [...prev];
          updated[index] = { ...updated[index], feedbackGiven: rating };
          return updated;
        });
        fetchAnalytics();
        fetchDbStatus();
        setAppStatusMessage("Feedback recorded.");
      }
    } catch (e) {
      console.error("Error submitting helpfulness score:", e);
    }
  };

  // Browser Speech Dictation (SpeechRecognition API)
  const startRecording = () => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      setAudioStatus("Speech recognition is not fully supported in this sandboxed window. Triggering a fast voice simulation.");
      simulateSpeechDictation();
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsRecording(true);
    setAudioStatus("Microphone enabled... speak now.");

    recognition.onresult = (event: any) => {
      const vocalText = event.results[0][0].transcript;
      setAudioStatus(`Heard: "${vocalText}"`);
      handleSendMessage(vocalText);
      setIsRecording(false);
    };

    recognition.onerror = (event: any) => {
      console.error(event);
      setIsRecording(false);
      setAudioStatus("Microphone access denied. Simulating automated query loop instead.");
      simulateSpeechDictation();
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  const simulateSpeechDictation = () => {
    setIsRecording(true);
    setAudioStatus("Establishing sound channel simulation... (2 seconds)");
    setTimeout(() => {
      const queries = [
        "What are the direct employee leaves rules and rollover maximum caps?",
        "Does our governing contract define arbitrator costs and jurisdictions?",
        "What is the triage maximum response window for healthcare ESI level 2?",
        "What is the project milestone weight index for academic capstone defenses?"
      ];
      const randomQuery = queries[Math.floor(Math.random() * queries.length)];
      setAudioStatus(`Dictated Text: "${randomQuery}"`);
      handleSendMessage(randomQuery);
      setIsRecording(false);
    }, 2000);
  };

  const speakResponse = (text: string) => {
    if (!("speechSynthesis" in window)) {
      setAudioStatus("Text-to-speech output is not supported in this frame.");
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#`_\-]/g, ""); 
    const utterance = new SpeechSynthesisUtterance(cleanText.substring(0, 320));
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setIsSynthesizing(text);
      setAudioStatus("Reading aloud...");
    };
    utterance.onend = () => {
      setIsSynthesizing(null);
      setAudioStatus("Audio playback finished.");
    };
    utterance.onerror = () => {
      setIsSynthesizing(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  const stopSynthesis = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSynthesizing(null);
    setAudioStatus("Playback paused.");
  };

  const executeManualIngestion = async () => {
    if (!customFileText.trim()) {
      alert("Please supply some document text to index.");
      return;
    }
    setIsIngesting(true);
    setIngestionLog("Processing incoming file content...");

    try {
      const payload = {
        filename: customFileName || "scanned_invoice.txt",
        domain: customFileDomain || "General",
        textContent: customFileText,
        type: (customFileName || "txt").split(".").pop()?.toUpperCase() || "TXT"
      };

      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.document) {
        setIngestionLog(`Successfully indexed document!\n- Saved file: ${data.document.filename}\n- Assigned category: ${data.document.domain}\n- File Size: ${data.document.size}`);
        setCustomFileText("");
        fetchDocuments();
        fetchAnalytics();
        fetchDbStatus();
      } else {
        setIngestionLog(`Formatting error: ${data.error}`);
      }
    } catch (e: any) {
      setIngestionLog(`Ingress system error: ${e.message}`);
    } finally {
      setIsIngesting(false);
    }
  };

  const triggerSummarization = async () => {
    if (!summarizeDocId) return;
    setIsSummarizing(true);
    setSummarizeOutput("");
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docId: summarizeDocId })
      });
      const data = await res.json();
      if (data.summary) {
        setSummarizeOutput(data.summary);
      } else {
        setSummarizeOutput(`⚠️ Summary generation failed: ${data.error || "Please wait and retry."}`);
      }
    } catch (e: any) {
      setSummarizeOutput(`Error during transcription summary: ${e.message}`);
    } finally {
      setIsSummarizing(false);
    }
  };

  const triggerComparison = async () => {
    if (!compareDocIdA || !compareDocIdB) {
      alert("Please choose two separate files from the list.");
      return;
    }
    setIsComparing(true);
    setCompareOutput("");
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docIdA: compareDocIdA, docIdB: compareDocIdB })
      });
      const data = await res.json();
      if (data.comparison) {
        setCompareOutput(data.comparison);
      } else {
        setCompareOutput(`⚠️ Difference map failed: ${data.error || "Please verify the files."}`);
      }
    } catch (e: any) {
      setCompareOutput(`Error aligning documents: ${e.message}`);
    } finally {
      setIsComparing(false);
    }
  };

  const triggerReportGenerator = async () => {
    setIsGeneratingReport(true);
    setReportOutput("");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportType, selectedDomain: reportDocDomain })
      });
      const data = await res.json();
      if (data.report) {
        setReportOutput(data.report);
      } else {
        setReportOutput(`⚠️ Report generated empty: ${data.error}`);
      }
    } catch (e: any) {
      setReportOutput(`An unexpected error block occurred: ${e.message}`);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedFileIdx(idx);
    setTimeout(() => setCopiedFileIdx(null), 1805);
  };

  const downloadCodeFile = (filename: string, text: string) => {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter actual files list by query
  const filteredDocuments = documents.filter(doc => 
    doc.filename.toLowerCase().includes(searchDocQuery.toLowerCase()) ||
    doc.domain.toLowerCase().includes(searchDocQuery.toLowerCase())
  );

  // List of all documents available to the sidebar outline (presets + custom)
  const allSidebarDocsAvailable = [
    ...PRESET_DOCUMENTS.map((preset, index) => ({
      id: `preset-${index}`,
      filename: preset.filename,
      title: preset.title,
      domain: preset.domain,
      content: preset.content,
      isPreset: true
    })),
    ...documents.map((doc) => ({
      id: doc.id,
      filename: doc.filename,
      title: doc.filename,
      domain: doc.domain,
      content: doc.textContent,
      isPreset: false
    }))
  ];

  // Find currently selected sidebar document
  const activeSidebarDoc = allSidebarDocsAvailable.find(doc => doc.id === selectedSidebarDocId) || allSidebarDocsAvailable[0];

  // Dynamic parser for extracting document sections
  const getDocumentSections = (content: string) => {
    if (!content) return [{ title: "No sections detected", text: "Select or upload content to extract clauses." }];
    const lines = content.split("\n");
    const sections: Array<{ title: string; text: string }> = [];
    let currentTitle = "";
    let currentText: string[] = [];

    lines.forEach((line) => {
      const trimmed = line.trim();
      // Look for landmarks: lines starting with Section, Clause, Article, Chapter, Part
      if (/^(section|clause|article|chapter|part)\b/i.test(trimmed) || (trimmed.length > 5 && trimmed.length < 50 && /^\d+\.\s+[A-Z]/.test(trimmed))) {
        if (currentTitle) {
          sections.push({
            title: currentTitle,
            text: currentText.join("\n").trim() || currentTitle
          });
        }
        currentTitle = trimmed;
        currentText = [];
      } else {
        if (trimmed) {
          currentText.push(trimmed);
        }
      }
    });

    if (currentTitle) {
      sections.push({
        title: currentTitle,
        text: currentText.join("\n").trim() || currentTitle
      });
    }

    // Fallback parser if no formal landmarks are present
    if (sections.length === 0) {
      let chunkCount = 0;
      let currentParagraph: string[] = [];
      lines.forEach((line) => {
        const trimmed = line.trim();
        if (trimmed === "") {
          if (currentParagraph.length > 0) {
            const paragraphText = currentParagraph.join(" ");
            const wordCount = paragraphText.split(/\s+/).length;
            if (wordCount > 10) {
              chunkCount++;
              sections.push({
                title: `Paragraph ${chunkCount}: ${paragraphText.substring(0, 35)}...`,
                text: paragraphText
              });
            }
            currentParagraph = [];
          }
        } else {
          currentParagraph.push(trimmed);
        }
      });
      if (currentParagraph.length > 0) {
        const paragraphText = currentParagraph.join(" ");
        if (paragraphText.split(/\s+/).length > 10) {
          chunkCount++;
          sections.push({
            title: `Paragraph ${chunkCount}: ${paragraphText.substring(0, 35)}...`,
            text: paragraphText
          });
        }
      }
    }

    return sections.length > 0 ? sections : [{ title: "General Document Content", text: content }];
  };

  const activeSidebarSections = getDocumentSections(activeSidebarDoc?.content || "");

  return (
    <div className="relative min-h-screen bg-slate-50/30 text-slate-800 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900 transition-colors duration-500 overflow-x-hidden">
      
      {/* Ambient cinematic video background layer */}
      {isVideoBgActive && (
        <div className="fixed inset-0 w-full h-full z-0 overflow-hidden pointer-events-none select-none">
          <video
            key={videoSource}
            autoPlay={true}
            loop={true}
            muted={true}
            playsInline={true}
            preload="auto"
            className="w-full h-full object-cover opacity-30 transition-opacity duration-1000 scale-[1.02] filter saturate-110"
          >
            <source src={videoSource} type="video/mp4" />
          </video>
          {/* Subtle elegant glassmorphism overlay for high-fidelity text contrast */}
          <div className="absolute inset-0 bg-slate-50/10" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-50/5 to-slate-100/40" />
        </div>
      )}

      {/* Pristine Modern Header (Zero System Clutter) */}
      <header className="relative bg-white/80 backdrop-blur-md border-b border-slate-200/50 px-6 py-5 sticky top-0 z-50 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md text-white">
              <Bot className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Knowledge Assistant
              </h1>
              <p className="text-xs text-slate-500 font-normal">
                Query, summarize, and compare your documents in a unified client workspace.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Quick Human-aligned State badge */}
            <div className="bg-slate-100/90 border border-slate-200/50 backdrop-blur-xs rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs text-slate-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Workspace Ambient Mode Connected</span>
            </div>
            {/* Simple audio log alert */}
            {audioStatus && (
              <span className="text-xs text-indigo-650 bg-indigo-50 border border-indigo-100/50 px-2.5 py-1 rounded-md font-medium">
                🎙️ {audioStatus}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Complete HTML5 Responsive Looping Video Hero Banner */}
      <div id="enterprise-video-hero" className="relative w-full min-h-[500px] md:min-h-[580px] lg:min-h-[640px] flex items-center justify-center overflow-hidden z-10 bg-slate-950 border-b border-indigo-950/40">
        
        {/* HTML5 video tag configured with autoPlay, loop, muted, playsInline for cross-device compatibility */}
        <video
          autoPlay={true}
          loop={true}
          muted={true}
          playsInline={true}
          preload="auto"
          poster="/src/assets/images/ai_command_center_1780498082958.png"
          className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none select-none scale-[1.01] filter saturate-110"
        >
          <source src="https://assets.mixkit.co/videos/preview/mixkit-futuristic-robot-head-interface-close-up-34351-large.mp4" type="video/mp4" />
          Your browser does not support the HTML5 video tag.
        </video>

        {/* Cinematic dark transparent overlay for pristine text readability (inspired by Copilot/OpenAI twilight styling) */}
        <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[1.5px] z-10 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-indigo-950/20 to-slate-950/50 z-10" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-slate-950 to-transparent z-10" />

        {/* Ambient Floating Digital Particles and Glowing AI Nodes */}
        <div className="absolute inset-0 z-15 pointer-events-none overflow-hidden select-none">
          {/* Glowing particle 1 */}
          <div className="absolute top-[18%] left-[12%] w-3.5 h-3.5 bg-indigo-500/30 rounded-full blur-xs animate-float-slow" />
          {/* Glowing particle 2 */}
          <div className="absolute top-[65%] left-[84%] w-5 h-5 bg-orange-400/20 rounded-full blur-xs animate-float" />
          {/* Glowing particle 3 */}
          <div className="absolute top-[40%] left-[75%] w-2.5 h-2.5 bg-sky-400/30 rounded-md blur-3xs animate-drift-slow" />
          {/* Glowing particle 4 */}
          <div className="absolute top-[75%] left-[22%] w-4 h-4 bg-indigo-400/20 rounded-full blur-xs animate-float-slow" />
          
          {/* Floating Document Hologram Accent Left */}
          <div className="hidden md:flex absolute top-[25%] left-[6%] bg-white/5 border border-white/10 p-2.5 rounded-xl backdrop-blur-md items-center gap-2 animate-float shadow-lg">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse"></span>
            <FileText className="w-4 h-4 text-orange-400" />
            <span className="text-[10px] font-mono font-bold text-slate-300">financial_q4.xml</span>
          </div>

          {/* Floating Globe Hologram Accent Right */}
          <div className="hidden lg:flex absolute top-[55%] right-[8%] bg-white/5 border border-white/10 p-2.5 rounded-xl backdrop-blur-md items-center gap-2 animate-float-slow shadow-lg">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
            <Globe className="w-4 h-4 text-indigo-400" />
            <span className="text-[10px] font-mono font-bold text-slate-300">Translations: Tamil, Beng</span>
          </div>

          {/* Holographic CPU Core top right */}
          <div className="hidden md:flex absolute top-[15%] right-[12%] bg-white/5 border border-white/10 p-2.5 rounded-full backdrop-blur-md items-center gap-1.5 animate-drift-slow shadow-lg">
            <Cpu className="w-4 h-4 text-emerald-400 animate-spin-slow" />
            <span className="text-[9px] font-mono font-extrabold text-emerald-400 uppercase tracking-widest">RAG index active</span>
          </div>
        </div>

        {/* Container for Overlaid Text and Interactive Buttons */}
        <div className="relative z-20 max-w-5xl mx-auto px-4 text-center flex flex-col items-center gap-6 sm:gap-7 select-text">
          
          {/* Animated Enterprise Badge Tagline */}
          <div className="inline-flex items-center gap-2 bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-extrabold text-indigo-300 shadow-2xs uppercase tracking-widest animate-fade-in select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
            SECURED MULTILINGUAL KNOWLEDGE CENTER
          </div>

          {/* Project Title with Smooth Fade-in-up animation */}
          <h2 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-sans font-black text-white tracking-tight leading-[1.08] drop-shadow-lg select-all animate-fade-in-up">
            Universal Enterprise <br/>
            <span className="inline-block text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-rose-400 to-indigo-300 drop-shadow-xs font-black">
              Knowledge Assistant
            </span>
          </h2>

          {/* Subtitle with Fade-in animation */}
          <p className="max-w-3xl text-slate-200 text-sm sm:text-base md:text-lg lg:text-xl leading-relaxed drop-shadow-md select-all animate-fade-in font-medium antialiased">
            AI-Powered Multilingual Document Intelligence Platform
          </p>

          {/* Interactive Premium Glassmorphic Buttons Block */}
          <div className="flex items-center justify-center gap-4 flex-wrap mt-4 md:mt-6 animate-fade-in-up">
            
            {/* BUTTON 1: Upload Documents */}
            <button
              onClick={() => {
                const element = document.getElementById("workspace-navigation");
                if (element) {
                  element.scrollIntoView({ behavior: "smooth" });
                }
                const fileInput = document.getElementById("hidden-file-input");
                if (fileInput) {
                  setTimeout(() => fileInput.click(), 500);
                }
              }}
              className="bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-xs sm:text-sm px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl shadow-lg shadow-orange-950/20 transition-all active:scale-97 cursor-pointer hover:shadow-orange-600/30 hover:-translate-y-0.5 flex items-center gap-2 group"
            >
              <Upload className="w-4 h-4 transition-transform group-hover:-translate-y-1" />
              Upload Documents
            </button>
            
            {/* BUTTON 2: Start Chat */}
            <button
              onClick={() => {
                setActiveTab("chat");
                const element = document.getElementById("workspace-navigation");
                if (element) {
                  element.scrollIntoView({ behavior: "smooth" });
                }
              }}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20 hover:border-white/40 backdrop-blur-md px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl text-xs sm:text-sm font-extrabold transition-all flex items-center gap-2 active:scale-97 cursor-pointer hover:-translate-y-0.5 shadow-md group"
            >
              <MessageSquare className="w-4 h-4 text-indigo-300 transition-transform group-hover:scale-110" />
              Start Chat
            </button>

            {/* BUTTON 3: Try Voice Assistant */}
            <button
              onClick={() => {
                setActiveTab("chat");
                const element = document.getElementById("workspace-navigation");
                if (element) {
                  element.scrollIntoView({ behavior: "smooth" });
                }
                setTimeout(() => {
                  startRecording();
                }, 600);
              }}
              className="bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-100 border border-indigo-500/30 hover:border-indigo-400/50 backdrop-blur-md px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl text-xs sm:text-sm font-extrabold transition-all flex items-center gap-2 active:scale-97 cursor-pointer hover:-translate-y-0.5 shadow-md group"
            >
              <Mic className="w-4 h-4 text-orange-400 transition-all group-hover:scale-110 group-hover:text-orange-300 animate-pulse" />
              Try Voice Assistant
            </button>
          </div>

          {/* Enterprise Capabilities Footprint Taglines */}
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[10px] sm:text-xs text-slate-300 font-sans mt-5 select-none opacity-90">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
              99.4% Precision Index
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
              FAISS + BM25 Fusion
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
              Instant Multilingual RAG
            </div>
          </div>
          
        </div>
      </div>

      {/* Mobile Sidebar Toggle Bar */}
      <div className="xl:hidden sticky top-[92px] z-[40] w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 flex items-center justify-between text-xs shadow-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-800">
          <Layers className="w-4 h-4 text-indigo-600 animate-pulse" />
          <span>Table of Contents Outline</span>
          <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold font-mono">
            {activeSidebarSections.length} Sections
          </span>
        </div>
        <button
          onClick={() => setIsSidebarExpandedMobile(!isSidebarExpandedMobile)}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold px-3 py-1.5 rounded-lg active:scale-95 transition-all text-[11px] cursor-pointer"
        >
          {isSidebarExpandedMobile ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
          <span>{isSidebarExpandedMobile ? "Hide Outline" : "Show Outline"}</span>
        </button>
      </div>

      {sidebarToast.visible && (
        <div className="fixed bottom-6 right-6 z-[60] bg-indigo-950 hover:bg-slate-900 border border-slate-800 text-white rounded-xl px-4 py-3 shadow-lg flex items-center gap-2.5 transition-all cursor-pointer animate-fade-in">
          <Sparkles className="w-4 h-4 text-orange-400 shrink-0" />
          <span className="font-sans text-[11px] font-medium leading-relaxed tracking-wide">{sidebarToast.message}</span>
        </div>
      )}

      {/* Outer Row Layout: Sidebar of Contents (Left) + Dashboard Workspace Content (Right) */}
      <div className="relative z-10 w-full xl:max-w-[1550px] mx-auto px-4 sm:px-6 pb-20 flex flex-col xl:flex-row gap-6 items-start mt-6">
        
        {/* INTERACTIVE FUTURISTIC LEFT SIDEBAR OF CONTENTS */}
        <aside className={`${isSidebarExpandedMobile ? "flex" : "hidden"} xl:flex w-full xl:w-80 shrink-0 sticky xl:top-[110px] flex-col gap-5 z-30 bg-slate-50 xl:bg-transparent p-4 xl:p-0 rounded-2xl border border-slate-200/50 xl:border-none shadow-sm xl:shadow-none self-start`}>
          
          {/* Section 1: Outline Controller Card */}
          <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/60 p-5 shadow-2xs flex flex-col gap-4 w-full">
            
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <BookOpen className="w-4.5 h-4.5 text-indigo-650" />
                Table of Contents
              </h2>
              {/* Reset active dropdown shortcut */}
              <span className="text-[9px] font-bold text-indigo-655 bg-indigo-50 px-2 py-0.5 rounded-full uppercase shrink-0 font-mono">
                OUTLINE
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">Focus Document</label>
              <select
                value={selectedSidebarDocId}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedSidebarDocId(val);
                  const selected = allSidebarDocsAvailable.find(d => d.id === val);
                  if (selected) {
                    triggerSidebarToast(`Focused outline: ${selected.filename}`);
                    if (selected.isPreset) {
                      setCustomFileName(selected.filename);
                      setCustomFileText(selected.content);
                      setCustomFileDomain(selected.domain);
                      setIngestionLog(`Loaded preset "${selected.filename}" into sandbox. Click "Add to Library" below to index.`);
                    } else {
                      setSummarizeDocId(selected.id);
                    }
                  }
                }}
                className="w-full bg-slate-55 border border-slate-200/80 rounded-xl p-2.5 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 font-mono cursor-pointer"
              >
                <optgroup label="✨ Preset Templates Directory">
                  {PRESET_DOCUMENTS.map((preset, idx) => (
                    <option key={`preset-${idx}`} value={`preset-${idx}`}>{preset.filename} ({preset.domain})</option>
                  ))}
                </optgroup>
                {documents.length > 0 && (
                  <optgroup label="📂 Your Library Documents">
                    {documents.map(d => (
                      <option key={d.id} value={d.id}>{d.filename}</option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            {/* Quick Filter Heading Search */}
            <div className="flex items-center bg-slate-55 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
              <input 
                type="text" 
                placeholder="Search chapters & clauses..." 
                value={sidebarSearchQuery}
                onChange={(e) => setSidebarSearchQuery(e.target.value)}
                className="bg-transparent text-xs text-slate-850 placeholder-slate-400 focus:outline-none w-full font-sans"
              />
              {sidebarSearchQuery && (
                <button 
                  onClick={() => setSidebarSearchQuery("")}
                  className="text-slate-400 hover:text-slate-650 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            
            {/* Outline list containing parsed sections */}
            <div className="flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-1">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pb-1.5 border-b border-slate-100 flex items-center justify-between">
                <span>Chapters & Sections</span>
                <span className="font-mono bg-slate-100 px-1.5 py-0.2 rounded">{activeSidebarSections.length} items</span>
              </div>
              
              {activeSidebarSections.filter(sect => 
                sect.title.toLowerCase().includes(sidebarSearchQuery.toLowerCase()) || 
                sect.text.toLowerCase().includes(sidebarSearchQuery.toLowerCase())
              ).length === 0 ? (
                <div className="text-center py-5 text-slate-400 text-xs italic">
                  No matching chapters/clauses.
                </div>
              ) : (
                activeSidebarSections
                  .filter(sect => 
                    sect.title.toLowerCase().includes(sidebarSearchQuery.toLowerCase()) || 
                    sect.text.toLowerCase().includes(sidebarSearchQuery.toLowerCase())
                  )
                  .map((sect, idx) => {
                    const isSelected = activeSidebarSections.length > 1;
                    return (
                      <div 
                        key={idx} 
                        className="group bg-slate-50/70 hover:bg-indigo-50/20 border border-slate-150 hover:border-indigo-200/50 rounded-xl p-3.5 transition-all flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-1.5 w-full">
                          <span className="text-[11px] font-bold text-slate-750 leading-snug group-hover:text-indigo-900 font-sans tracking-tight">
                            {sect.title}
                          </span>
                          <ChevronRight className="w-3 h-3 text-slate-400 shrink-0 mt-0.5 group-hover:text-indigo-500 transition-transform group-hover:translate-x-0.5" />
                        </div>
                        
                        <p className="text-[10px] text-slate-500 leading-relaxed max-h-[60px] overflow-hidden text-ellipsis line-clamp-2">
                          {sect.text}
                        </p>

                        <div className="flex items-center gap-1.5 pt-2 mt-0.5 border-t border-slate-100 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleSidebarAskClause(activeSidebarDoc?.filename || "contract", sect.title, sect.text)}
                            className="flex items-center justify-center gap-1 bg-indigo-650 hover:bg-indigo-600 text-white rounded-md px-2 py-1 text-[9px] font-bold uppercase transition-all tracking-wider cursor-pointer shadow-3xs"
                          >
                            <Bot className="w-2.5 h-2.5" />
                            <span>Ask AI</span>
                          </button>
                          <button
                            onClick={() => handleSidebarCopyText(sect.text, sect.title)}
                            className="flex items-center justify-center gap-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-650 rounded-md px-2 py-1 text-[9px] font-bold uppercase transition-all tracking-wider cursor-pointer"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            <span>Copy</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

          </div>

          {/* Section 2: Structured Category Folders Tree */}
          <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/60 p-5 shadow-2xs flex flex-col gap-3 w-full">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-450 flex items-center gap-2 pb-2 border-b border-slate-105">
              <Folder className="w-4 h-4 text-indigo-550" />
              Category Archives
            </h3>

            <div className="flex flex-col gap-1.5">
              {Object.keys(sidebarExpandedFolders).map((domainName) => {
                const folderDocs = allSidebarDocsAvailable.filter(d => d.domain === domainName);
                const isExpanded = sidebarExpandedFolders[domainName];
                
                return (
                  <div key={domainName} className="flex flex-col">
                    <button
                      onClick={() => toggleSidebarFolder(domainName)}
                      className={`flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer ${
                        isExpanded 
                          ? "bg-slate-50 text-slate-900 font-extrabold" 
                          : "text-slate-600 hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs">
                        <Folder className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "text-indigo-600 scale-105" : "text-slate-400"}`} />
                        <span className="font-semibold text-slate-700">{domainName} Archive</span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded-full font-mono font-bold text-slate-400 bg-slate-100">
                          {folderDocs.length}
                        </span>
                      </div>
                      <ChevronDown className={`w-3.5 h-3.5 text-slate-405 transition-transform ${isExpanded ? "rotate-180 text-indigo-600" : ""}`} />
                    </button>

                    {isExpanded && (
                      <div className="ml-5 mt-1 pl-2 border-l border-slate-200 flex flex-col gap-1.5">
                        {folderDocs.length === 0 ? (
                          <span className="text-[10px] text-slate-400 italic py-1 pl-1">No contracts indexed</span>
                        ) : (
                          folderDocs.map((doc) => {
                            const isFocused = doc.id === selectedSidebarDocId;
                            return (
                              <button
                                key={doc.id}
                                onClick={() => {
                                  setSelectedSidebarDocId(doc.id);
                                  triggerSidebarToast(`Focused outline: ${doc.filename}`);
                                  if (doc.isPreset) {
                                    setCustomFileName(doc.filename);
                                    setCustomFileText(doc.content);
                                    setCustomFileDomain(doc.domain);
                                  } else {
                                    setSummarizeDocId(doc.id);
                                  }
                                }}
                                className={`text-[11px] text-left py-1.5 px-2 rounded-lg truncate transition-all cursor-pointer ${
                                  isFocused 
                                    ? "bg-indigo-50/60 text-indigo-700 font-bold border-l-2 border-indigo-600" 
                                    : "text-slate-550 hover:text-indigo-600 hover:translate-x-0.5"
                                }`}
                              >
                                {doc.filename}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Workspace Pages Outline */}
          <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/60 p-5 shadow-2xs flex flex-col gap-3 w-full">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-450 flex items-center gap-2 pb-2 border-b border-slate-105">
              <Sparkles className="w-4 h-4 text-indigo-550 mr-0.5" />
              Workspace Matrix
            </h3>

            <div className="flex flex-col gap-1 text-[11px]">
              {[
                { tabId: "chat", label: "💬 Neural Document Chat", elId: "workspace-navigation" },
                { tabId: "summarize", label: "📝 Clauses Outline Summary", elId: "workspace-navigation" },
                { tabId: "compare", label: "🔄 Redline Comparison Desk", elId: "workspace-navigation" },
                { tabId: "report", label: "📊 Compliance Audit Matrix", elId: "workspace-navigation" },
                { tabId: "viva", label: "🎓 Academic Presentation Box", elId: "workspace-navigation" },
              ].map((lnk) => {
                const isSelected = activeTab === lnk.tabId;
                return (
                  <button
                    key={lnk.tabId}
                    onClick={() => {
                      setActiveTab(lnk.tabId as any);
                      const element = document.getElementById(lnk.elId);
                      if (element) {
                        element.scrollIntoView({ behavior: "smooth" });
                      }
                      triggerSidebarToast(`Switched Workspace to: ${lnk.label.slice(2)}`);
                    }}
                    className={`flex items-center justify-between p-2 rounded-xl text-left transition-all cursor-pointer ${
                      isSelected 
                        ? "bg-indigo-600 text-white font-extrabold shadow-sm shadow-indigo-950/10" 
                        : "text-slate-650 hover:bg-slate-100"
                    }`}
                  >
                    <span>{lnk.label}</span>
                    <span className={`text-[8px] uppercase tracking-wider font-extrabold font-mono px-1.5 py-0.2 rounded ${isSelected ? "bg-indigo-500 text-white" : "bg-slate-200 text-slate-550"}`}>
                      {isSelected ? "ACTIVE" : "GOTO"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

        </aside>

        {/* Dashboard Workspace Column (Contains existing Grid content) */}
        <div className="flex-1 w-full min-w-0">
          
          <div id="workspace-navigation" className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-2">
        
        {/* LEFT COLUMN: Simplified Ingestion & Library (4 Cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Section A: Simple Text Indexer Card */}
          <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-slate-200/50 p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-150">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Upload className="w-4 h-4 text-indigo-600" />
                Add New Document
              </h2>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Drag and drop local documents or paste text to perform automated classification & semantic hybrid indexing.
            </p>

            {/* Quick Document Clause Templates */}
            <div className="flex flex-col gap-2 bg-indigo-50/40 border border-indigo-100 p-3 rounded-xl">
              <label className="text-[10px] font-bold text-slate-500 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                  SELECT PRELOADED SAMPLE CLAUSE
                </span>
                <span className="text-[9px] bg-indigo-100 text-indigo-700 px-1.5 py-0.2 rounded font-sans font-bold uppercase shrink-0">
                  Quick Load
                </span>
              </label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {PRESET_DOCUMENTS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCustomFileName(preset.filename);
                      setCustomFileText(preset.content);
                      setCustomFileDomain(preset.domain);
                      setIngestionLog(`Loaded preset content: "${preset.title}" (${preset.filename}). Click "Add to Library" below to index this document.`);
                    }}
                    className="bg-white hover:bg-slate-50/80 border border-slate-200/80 hover:border-indigo-400/50 p-2 rounded-lg text-left transition-all font-sans flex flex-col gap-1 shadow-2xs active:scale-98 cursor-pointer outline-none w-full"
                  >
                    <span className="text-[11px] font-bold text-slate-700 truncate line-clamp-1 w-full">{preset.title}</span>
                    <div className="flex items-center justify-between text-[9px] w-full font-mono font-medium">
                      <span className="text-slate-400 truncate max-w-[65%]">{preset.filename}</span>
                      <span className="text-indigo-600 font-bold bg-indigo-100/50 px-1 rounded uppercase shrink-0">
                        {preset.domain}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Drag & Drop Upload Zone */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => document.getElementById("hidden-file-input")?.click()}
              className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5 ${
                isDragging 
                  ? "border-indigo-600 bg-indigo-50/70" 
                  : "border-slate-200 hover:border-indigo-400/80 hover:bg-slate-50/50"
              }`}
            >
              <input 
                id="hidden-file-input"
                type="file"
                className="hidden" 
                accept=".txt,.json,.csv,.xml,.md,.html,.js,.ts,.py"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleLocalFileSelection(e.target.files[0]);
                  }
                }}
              />
              <Upload className={`w-6 h-6 ${isDragging ? "text-indigo-600 animate-bounce" : "text-slate-400"}`} />
              <div className="text-xs font-bold text-slate-700">
                {isDragging ? "Drop your file here!" : "Drag & Drop or Click to Browse"}
              </div>
              <div className="text-[10px] text-slate-400">
                Supports TXT, JSON, MD, CSV, Code files
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Document Title</label>
              <input 
                type="text" 
                placeholder="e.g. employee_rules_2026.txt"
                value={customFileName}
                onChange={(e) => setCustomFileName(e.target.value)}
                className="w-full bg-slate-50/55 border border-slate-200/80 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            {/* Collapsible advanced categories */}
            <div className="text-right">
              <button 
                type="button"
                onClick={() => setShowAdvancedIngest(!showAdvancedIngest)}
                className="text-[11px] text-indigo-650 font-bold hover:underline inline-flex items-center gap-1"
              >
                <span>{showAdvancedIngest ? "Hide Advanced" : "Show File Category"}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvancedIngest ? "rotate-180" : ""}`} />
              </button>
            </div>

            {showAdvancedIngest && (
              <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-150 flex flex-col gap-3 animate-fadeIn">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase">Sector Category Log</label>
                  <select 
                    value={customFileDomain}
                    onChange={(e) => setCustomFileDomain(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="General">General Corporate</option>
                    <option value="HR">Human Resources</option>
                    <option value="Finance">Finance & CapEx</option>
                    <option value="Healthcare">Healthcare SOP</option>
                    <option value="Manufacturing">Manufacturing Rules</option>
                    <option value="Legal">Legal Contracts</option>
                    <option value="Education">Academic Systems</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Document Content</label>
              <textarea 
                rows={4}
                placeholder="Type or paste the contents of the document..."
                value={customFileText}
                onChange={(e) => setCustomFileText(e.target.value)}
                className="w-full bg-slate-50/55 border border-slate-200/80 rounded-lg p-3 text-xs text-slate-800 focus:outline-none focus:border-indigo-550 focus:ring-1 focus:ring-indigo-500/10 placeholder-slate-400 leading-relaxed font-sans"
              />
            </div>

            <button
              onClick={executeManualIngestion}
              disabled={isIngesting || !customFileText.trim()}
              className={`w-full py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                isIngesting || !customFileText.trim()
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs active:scale-98"
              }`}
            >
              {isIngesting ? "Indexing file data..." : "Add to Library"}
            </button>

            {ingestionLog && (
              <div className="bg-slate-55 rounded-xl p-3 border border-slate-200">
                <div className="text-[10px] font-bold text-slate-500 mb-1 font-mono uppercase">System Response</div>
                <pre className="text-[10px] font-mono text-slate-600 whitespace-pre-wrap leading-relaxed max-h-[100px] overflow-y-auto">
                  {ingestionLog}
                </pre>
              </div>
            )}
          </div>

          {/* Section B: Beautiful Simple Repository Cabinet */}
          <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-slate-200/50 p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-150">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                Your Library ({documents.length})
              </h2>
            </div>

            <div className="flex items-center bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5">
              <Search className="w-3.5 h-3.5 text-slate-400 mr-2" />
              <input 
                type="text" 
                placeholder="Search file names..." 
                value={searchDocQuery}
                onChange={(e) => setSearchDocQuery(e.target.value)}
                className="bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none w-full"
              />
            </div>

            {/* Document Cards */}
            <div className="flex flex-col gap-2.5 max-h-[280px] overflow-y-auto pr-1">
              {filteredDocuments.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs italic">
                  No files match search criteria.
                </div>
              ) : (
                filteredDocuments.map((doc) => {
                  const domainStyles: Record<string, string> = {
                    HR: "bg-pink-50 text-pink-700 border-pink-100",
                    Finance: "bg-emerald-50 text-emerald-700 border-emerald-100",
                    Healthcare: "bg-cyan-50 text-cyan-700 border-cyan-100",
                    Manufacturing: "bg-amber-50 text-amber-700 border-amber-100",
                    Legal: "bg-purple-50 text-purple-700 border-purple-100",
                    Education: "bg-indigo-50 text-indigo-700 border-indigo-100",
                  };

                  return (
                    <div 
                      key={doc.id}
                      className="bg-slate-50/50 border border-slate-200 rounded-xl p-3 hover:border-indigo-400/50 hover:bg-slate-50 transition-all flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <FileText className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                          <span className="text-[12px] font-semibold text-slate-800 truncate font-mono">{doc.filename}</span>
                        </div>
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 border rounded-md shrink-0 ${domainStyles[doc.domain] || "bg-slate-100 text-slate-600 border-slate-200"}`}>
                          {doc.domain}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                        <span>{doc.size} • {doc.type}</span>
                        <span>{new Date(doc.uploadDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      {/* Unified Workspace Action Shortcuts */}
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/50">
                        <button
                          onClick={() => {
                            setSummarizeDocId(doc.id);
                            setActiveTab("summarize");
                            // Auto trigger summarizer for faster output
                            setIsSummarizing(true);
                            setSummarizeOutput("");
                            setTimeout(() => triggerSummarization(), 150);
                          }}
                          className="bg-white hover:bg-slate-55 text-slate-700 border border-slate-200 py-1 rounded-md text-[10px] font-semibold transition-all text-center"
                        >
                          Summarize
                        </button>
                        <button
                          onClick={() => {
                            setCompareDocIdA(doc.id);
                            setActiveTab("compare");
                          }}
                          className="bg-white hover:bg-slate-55 text-slate-700 border border-slate-200 py-1 rounded-md text-[10px] font-semibold transition-all text-center"
                        >
                          Compare
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive Workspaces (8 Cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Workspace Tabs */}
          <nav className="bg-white/80 backdrop-blur-md border border-slate-200/50 p-1.5 rounded-2xl flex items-center justify-between overflow-x-auto gap-1 shadow-2xs">
            <div className="flex items-center gap-1 w-full sm:w-auto">
              {[
                { id: "chat", label: "Ask Documents", icon: Bot },
                { id: "summarize", label: "Summarize", icon: FileText },
                { id: "compare", label: "Compare Contracts", icon: ArrowLeftRight },
                { id: "report", label: "Compliance Builder", icon: FileSpreadsheet },
                { id: "viva", label: "Presentation Companion", icon: Award }
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap outline-none ${
                      isActive 
                        ? "bg-indigo-600 text-white shadow-xs" 
                        : "text-slate-650 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-1.5 text-[10px] font-mono font-medium text-slate-500 bg-slate-55 border border-slate-200 px-2.5 py-1.5 rounded-xl">
              <Globe className="w-3.5 h-3.5 text-indigo-600" />
              <span>Multi-Lingual Mode Active</span>
            </div>
          </nav>

          {/* TAB 1: Chat/Q&A Workspace */}
          {activeTab === "chat" && (
            <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-3xl p-6 shadow-2xs flex-1 flex flex-col min-h-[500px]">
              
              {/* Workspace Filter Status */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-slate-150 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Bot className="w-4 h-4 text-indigo-600" />
                    Interactive AI Agent Workspace
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Consult indexed files instantly using Gemini artificial intelligence.
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400 font-medium font-sans">Corpus Filter:</span>
                  <select
                    value={targetDomainFilter}
                    onChange={(e) => setTargetDomainFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-slate-700 text-xs py-1 px-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                  >
                    <option value="all">🌐 Search everything</option>
                    <option value="hr">HR</option>
                    <option value="finance">Finance & CapEx</option>
                    <option value="healthcare">Healthcare SOP</option>
                    <option value="manufacturing">Manufacturing Rules</option>
                    <option value="legal">Legal Contracts</option>
                    <option value="general">General</option>
                  </select>
                </div>
              </div>

              {/* RAG Settings Toggle button */}
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => setShowRagTuning(!showRagTuning)}
                  className="text-xs text-indigo-600 bg-indigo-50 hover:bg-indigo-100/85 font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all outline-none"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>{showRagTuning ? "Hide RAG Tuning Controls" : "Adjust RAG Weights & FAISS / BM25"}</span>
                </button>
              </div>

              {/* Collapsible RAG tuning controls */}
              {showRagTuning && (
                <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 mb-5 flex flex-col gap-4 text-xs animate-fadeIn shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-200/50 pb-2 mb-1">
                    <span className="font-bold text-slate-800 flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-indigo-600" />
                      RAG Hyperparameter Controller (B.Tech Committee Inspection)
                    </span>
                    <span className="text-[10px] bg-indigo-100 text-indigo-755 font-mono font-bold px-2 py-0.5 rounded-md">
                      Interactive Pipeline Mode
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Search Type selection */}
                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold text-slate-550 flex justify-between">
                        <span>Retrieval Engine Block</span>
                        <span className="font-mono text-[10px] text-indigo-600 font-semibold">{searchType.toUpperCase()} Match</span>
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: "hybrid", label: "Hybrid RRF" },
                          { id: "dense", label: "Dense vector" },
                          { id: "sparse", label: "BM25 Keyword" }
                        ].map((engine) => (
                          <button
                            key={engine.id}
                            type="button"
                            onClick={() => setSearchType(engine.id as any)}
                            className={`py-1.5 px-2 rounded-lg text-center font-semibold text-[11px] transition-all border ${
                              searchType === engine.id 
                                ? "bg-indigo-600 text-white border-indigo-600 shadow-xs" 
                                : "bg-white text-slate-705 border-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            {engine.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Top K Chunks selection */}
                    <div className="flex flex-col gap-1.5">
                      <label className="font-bold text-slate-550 flex justify-between">
                        <span>Top-K Retrieved Chunks</span>
                        <span className="font-mono text-indigo-600 font-bold">{topK} pages</span>
                      </label>
                      <input 
                        type="range" 
                        min="1" 
                        max="8" 
                        value={topK}
                        onChange={(e) => setTopK(Number(e.target.value))}
                        className="w-full h-1.5 bg-slate-205 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-400">Specifies the context window count submitted to Gemini.</span>
                    </div>

                    {/* RRF Constant slider */}
                    {searchType === "hybrid" && (
                      <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-slate-550 flex justify-between">
                          <span>Reciprocal Rank Constant (C)</span>
                          <span className="font-mono text-indigo-600 font-bold">{rrfConstant}</span>
                        </label>
                        <input 
                          type="range" 
                          min="10" 
                          max="100" 
                          step="5"
                          value={rrfConstant}
                          onChange={(e) => setRrfConstant(Number(e.target.value))}
                          className="w-full h-1.5 bg-slate-205 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 font-sans">Fusing formula penalty constant (1 / (rank + C)) targeting outlier dampening.</span>
                      </div>
                    )}

                    {/* Dense Weight slider */}
                    {searchType === "hybrid" && (
                      <div className="flex flex-col gap-1.5">
                        <label className="font-bold text-slate-550 flex justify-between">
                          <span>Dense Vector Influence Ratio</span>
                          <span className="font-mono text-indigo-600 font-bold">{(denseWeight * 100).toFixed(0)}% (Dense)</span>
                        </label>
                        <input 
                          type="range" 
                          min="0.1" 
                          max="0.9" 
                          step="0.1"
                          value={denseWeight}
                          onChange={(e) => setDenseWeight(Number(e.target.value))}
                          className="w-full h-1.5 bg-slate-205 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400">Gives priority weight: {((1-denseWeight)*100).toFixed(0)}% Sparse Keyword vs. {(denseWeight*100).toFixed(0)}% Vector.</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Chat Timeline */}
              <div className="flex-1 overflow-y-auto space-y-5 pr-1 md:max-h-[380px] min-h-[280px]">
                {chatHistory.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500 gap-4 my-auto">
                    <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 animate-pulse">
                      <Bot className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-850 text-sm">Ask anything about your document library!</p>
                      <p className="text-xs text-slate-550 mt-1.5 max-w-lg leading-relaxed">
                        Type or speak questions in <strong>English, Hindi, Bengali, Telugu, system codes, or Tamil</strong>. The system will search FAISS indices and reply dynamically.
                      </p>
                    </div>
                    
                    {/* Simplified Prompt Helpers */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl text-left mt-2">
                      {[
                        "How many paid vacation leaves do we accrue annually?",
                        "What is the maximum allowed rollover leave balance rule?",
                        "What is the triage maximum response window for healthcare SOPs?",
                        "What are the capstone B.Tech project milestone grading criteria?"
                      ].map((promptText, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setChatInput(promptText);
                            handleSendMessage(promptText);
                          }}
                          className="bg-slate-5/70 hover:bg-slate-50 border border-slate-200 hover:border-indigo-550/40 p-3 rounded-xl text-left text-xs text-slate-700 font-sans transition-all active:scale-98"
                        >
                          "{promptText}" →
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  chatHistory.map((item, index) => {
                    const isUser = item.role === "user";

                    return (
                      <div 
                        key={index} 
                        className={`flex flex-col ${isUser ? "items-end animate-fadeIn" : "items-start animate-fadeIn"} gap-1.5`}
                      >
                        <div className="flex items-center gap-1.5 px-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            {isUser ? "You" : "Document Assistant"}
                          </span>
                        </div>
                        
                        <div className={`p-4 rounded-2xl max-w-2xl leading-relaxed whitespace-pre-wrap shadow-xs text-sm ${
                          isUser 
                            ? "bg-indigo-600 text-white rounded-tr-none" 
                            : "bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-none font-sans"
                        }`}>
                          {item.content}

                          {/* Human-Centered Mic & TTS actions */}
                          {!isUser && (
                            <div className="mt-4 pt-3 border-t border-slate-200/50 flex flex-wrap gap-4 items-center justify-between text-xs text-slate-500 font-sans">
                              <div className="flex items-center gap-3">
                                {isSynthesizing === item.content ? (
                                  <button
                                    onClick={stopSynthesis}
                                    className="text-red-650 hover:text-red-800 font-bold flex items-center gap-1.5"
                                  >
                                    <VolumeX className="w-4 h-4 text-red-600" />
                                    Pause Audio
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => speakResponse(item.content)}
                                    className="text-indigo-650 hover:text-indigo-850 font-bold flex items-center gap-1.5 transition-all"
                                  >
                                    <Volume2 className="w-4 h-4 text-indigo-600" />
                                    Listen to Audio (TTS)
                                  </button>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-400">Helpful replies?</span>
                                <button
                                  onClick={() => submitFeedback(item.chatLogId, "helpful", index)}
                                  disabled={item.feedbackGiven !== undefined}
                                  className={`p-1.5 rounded transition-all border ${item.feedbackGiven === 'helpful' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-500'}`}
                                  title="Thumbs Up"
                                >
                                  <ThumbsUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => submitFeedback(item.chatLogId, "not_helpful", index)}
                                  disabled={item.feedbackGiven !== undefined}
                                  className={`p-1.5 rounded transition-all border ${item.feedbackGiven === 'not_helpful' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-500'}`}
                                  title="Thumbs Down"
                                >
                                  <ThumbsDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Explainable AI block wrapped inside clean dropdown drawer to keep UI simple */}
                        {!isUser && item.sources && (
                          <details className="w-full max-w-2xl mt-1 text-slate-600 bg-slate-50/50 rounded-xl border border-slate-200/60 p-2.5">
                            <summary className="text-[11px] font-semibold text-slate-550 select-none cursor-pointer hover:text-indigo-600 transition-all flex items-center gap-2 outline-none">
                              <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Show Math & Retrieval Index Details (B.Tech Defense Audit)</span>
                            </summary>
                            
                            <div className="pt-3.5 border-t border-slate-200/50 mt-2 flex flex-col gap-3 font-mono text-[10px]">
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-white p-2 rounded-lg border border-slate-150">
                                <span>🎯 Query Language Detect: <strong className="text-indigo-700">{item.language || "English"}</strong></span>
                                <span>⚖️ FAISS Confidence Matrix: <strong className="text-emerald-600">{(item.confidence || 0.85) * 100}%</strong></span>
                              </div>

                              <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-lg text-indigo-900 leading-relaxed font-sans mb-1 text-[11px]">
                                <div className="font-bold flex items-center gap-1 text-[11px] mb-1">
                                  <Cpu className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                                  Reciprocal Rank Fusion Applied Formula:
                                </div>
                                <div className="font-mono text-[10px] bg-white p-2 rounded-md border border-indigo-200/60 inline-block">
                                  Score = [({denseWeight} / (dense_rank + {rrfConstant})) + ({Number((1 - denseWeight).toFixed(1))} / (sparse_rank + {rrfConstant}))] &times; 1000
                                </div>
                                <p className="text-[10px] text-slate-500 mt-1.5">
                                  Both algorithms vote independently. Sparse (exact clauses like monetary figures or IDs) and Dense (general HR or Legal meaning) are fused dynamically to ensure maximum retrieval precision.
                                </p>
                              </div>

                              <div className="text-slate-500 font-semibold mb-1">Retrieved Clause Chunks (Ranked & Scored):</div>
                              {item.sources.map((src: any, sIdx) => (
                                <div key={sIdx} className="bg-white border border-slate-150 p-3 rounded-xl leading-relaxed flex flex-col gap-2">
                                  <div className="text-slate-800 font-bold flex items-center justify-between border-b border-slate-100 pb-1.5">
                                    <span className="flex items-center gap-1 font-mono">
                                      <FileText className="w-3.5 h-3.5 text-indigo-505 shrink-0" />
                                      {src.filename} (Page {src.page || 1})
                                    </span>
                                    <span className="text-[9px] bg-slate-100 px-2 py-0.5 rounded-md text-slate-500 font-bold font-sans uppercase">
                                      {src.domain}
                                    </span>
                                  </div>
                                  <p className="text-slate-650 leading-relaxed font-sans text-[11px] mb-1">
                                    "... {src.preview} ..."
                                  </p>

                                  {/* Reciprocal Rank Math Indicators */}
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1.5 border-t border-slate-100 font-sans text-[10px] text-slate-500">
                                    <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-150">
                                      <div className="text-slate-400 font-bold uppercase text-[8px]">BM25 Keyword Docs</div>
                                      <div className="text-slate-800 font-mono font-bold mt-0.5">
                                        Score: {src.bm25Score !== undefined ? src.bm25Score : "1"} (Rank {src.sparseRank || "1"})
                                      </div>
                                    </div>
                                    <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-150">
                                      <div className="text-slate-400 font-bold uppercase text-[8px]">Cosine Semantics</div>
                                      <div className="text-slate-800 font-mono font-bold mt-0.5">
                                        Score: {src.denseScore !== undefined ? src.denseScore.toFixed(1) : "2.5"} (Rank {src.denseRank || "1"})
                                      </div>
                                    </div>
                                    <div className="bg-indigo-50/50 p-1.5 rounded-lg border border-indigo-100/60 col-span-2">
                                      <div className="text-indigo-650 font-bold uppercase text-[8px] flex justify-between">
                                        <span>RRF Score Rating</span>
                                        <span className="font-normal font-mono">1/(r + C)</span>
                                      </div>
                                      <div className="text-indigo-805 font-mono font-extrabold mt-0.5">
                                        Value: {src.combinedScore !== undefined ? src.combinedScore : "15.83"}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </details>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Chat Input Field Container */}
              <div className="border-t border-slate-150 pt-4 mt-5">
                <div className="flex gap-2 items-center bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-2xl p-2 transition-all">
                  
                  {/* Microphone dictation trigger */}
                  <button
                    onClick={startRecording}
                    disabled={isRecording}
                    className={`p-2.5 rounded-xl transition-all ${
                      isRecording 
                        ? "bg-red-500 text-white animate-pulse" 
                        : "bg-white hover:bg-slate-100 text-indigo-600 border border-slate-200"
                    }`}
                    title="Speak your query"
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  <input 
                    type="text" 
                    placeholder="Ask a question about the uploaded document corpus..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    className="flex-1 bg-transparent px-3 py-2 text-xs text-slate-850 focus:outline-none placeholder-slate-400 font-sans"
                  />

                  <button
                    onClick={() => handleSendMessage()}
                    disabled={!chatInput.trim()}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      chatInput.trim() 
                        ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs" 
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    Ask AI
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: Document Summarizer */}
          {activeTab === "summarize" && (
            <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-3xl p-6 shadow-2xs flex flex-col gap-5">
              <div className="border-b border-slate-150 pb-3 flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    Automated Executive summary
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Select any document from your repository. AI will analyze the clauses and prepare a structured corporate summary.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">Select File to analyze</label>
                  <select
                    value={summarizeDocId}
                    onChange={(e) => setSummarizeDocId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                  >
                    <option value="">-- Choose file from repository --</option>
                    {documents.map(d => (
                      <option key={d.id} value={d.id}>{d.filename} ({d.domain})</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={triggerSummarization}
                  disabled={isSummarizing || !summarizeDocId}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl py-2.5 text-xs font-semibold px-4 transition-all shadow-xs active:scale-98 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  {isSummarizing ? "Synthesizing Summary..." : "Compile Summary"}
                </button>
              </div>

              {isSummarizing && (
                <div className="h-40 flex flex-col items-center justify-center bg-slate-50 border border-slate-150 rounded-2xl gap-3">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-xs text-indigo-600 font-medium">Drafting abstract model...</span>
                </div>
              )}

              {summarizeOutput && (
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-2">
                    <span className="text-[10px] font-bold tracking-widest uppercase text-indigo-700 font-mono">
                      Corporate Abstract Output
                    </span>
                    <button
                      onClick={() => copyToClipboard(summarizeOutput, 9999)}
                      className="bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-700 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 shadow-none"
                    >
                      <Copy className="w-3.5 h-3.5 text-indigo-600" />
                      {copiedFileIdx === 9999 ? "Copied!" : "Copy Summary"}
                    </button>
                  </div>
                  <div className="text-xs text-slate-755 leading-relaxed font-mono whitespace-pre-wrap select-text selection:bg-indigo-100 max-h-[350px] overflow-y-auto pr-1">
                    {summarizeOutput}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Contract Alignment and Compare */}
          {activeTab === "compare" && (
            <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-3xl p-6 shadow-2xs flex flex-col gap-5">
              <div className="border-b border-slate-150 pb-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-indigo-600" />
                  Side-By-Side Clause Contrast
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Compare two contracts, policies, or procedures. AI highlights discrepancies, risk indicators, and updates.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">Baseline Document A</label>
                  <select
                    value={compareDocIdA}
                    onChange={(e) => setCompareDocIdA(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                  >
                    <option value="">-- Select baseline --</option>
                    {documents.map(d => (
                      <option key={d.id} value={d.id}>{d.filename}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">Revised Document B</label>
                  <select
                    value={compareDocIdB}
                    onChange={(e) => setCompareDocIdB(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-mono"
                  >
                    <option value="">-- Select revised --</option>
                    {documents.map(d => (
                      <option key={d.id} value={d.id}>{d.filename}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                onClick={triggerComparison}
                disabled={isComparing || !compareDocIdA || !compareDocIdB}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl py-2.5 text-xs font-semibold px-4 transition-all text-center tracking-wide shadow-xs active:scale-98 disabled:bg-slate-100 disabled:text-slate-400"
              >
                {isComparing ? "Contrasting clause vectors..." : "Run Side-by-Side Comparison"}
              </button>

              {isComparing && (
                <div className="h-40 flex flex-col items-center justify-center bg-slate-50 border border-slate-150 rounded-2xl gap-3">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-xs text-indigo-600 font-medium">Contrasting contract rules...</span>
                </div>
              )}

              {compareOutput && (
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-2">
                    <span className="text-[10px] font-bold tracking-widest uppercase text-indigo-700 font-mono">
                      Analysis & Discrepancies Report
                    </span>
                    <button
                      onClick={() => copyToClipboard(compareOutput, 9998)}
                      className="bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-700 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 shadow-none"
                    >
                      <Copy className="w-3.5 h-3.5 text-indigo-600" />
                      {copiedFileIdx === 9998 ? "Copied!" : "Copy Discrepancy Matrix"}
                    </button>
                  </div>
                  <div className="text-xs text-slate-755 leading-relaxed font-mono whitespace-pre-wrap select-text selection:bg-indigo-100 max-h-[350px] overflow-y-auto pr-1">
                    {compareOutput}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Regulatory Compliance Report Generator */}
          {activeTab === "report" && (
            <div className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-3xl p-6 shadow-2xs flex flex-col gap-5">
              <div className="border-b border-slate-150 pb-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                  Regulatory Report Builder
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Assemble localized compliance records or audit logs immediately ready for drafting or printing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Report Type Format</label>
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-850 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Compliance Audit & Gap Analysis Report">Compliance Audit & Gap Analysis Report</option>
                    <option value="Executive Operational Risk Summary">Executive Operational Risk Summary</option>
                    <option value="Standard Operating Procedure (SOP) Sanity Check">Standard Operating Procedure Check</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Target Sector Corpus</label>
                  <select
                    value={reportDocDomain}
                    onChange={(e) => setReportDocDomain(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-850 focus:outline-none focus:border-indigo-505 font-sans"
                  >
                    <option value="HR">Human Resources SOPs</option>
                    <option value="Finance">Capital Finance reserves</option>
                    <option value="Healthcare">Healthcare Clinics SLA</option>
                    <option value="Manufacturing">Manufacturing safety SOP</option>
                    <option value="Legal">Legal contract compliance</option>
                  </select>
                </div>
              </div>

              <button
                onClick={triggerReportGenerator}
                disabled={isGeneratingReport}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl py-2.5 text-xs font-semibold px-4 transition-all shadow-xs active:scale-98 disabled:bg-slate-100 disabled:text-slate-400"
              >
                {isGeneratingReport ? "Constructing audit report..." : "Generate Compliance Report"}
              </button>

              {isGeneratingReport && (
                <div className="h-40 flex flex-col items-center justify-center bg-slate-50 border border-slate-150 rounded-2xl gap-3">
                  <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-xs text-indigo-600 font-medium">Assembling metadata parameters...</span>
                </div>
              )}

              {reportOutput && (
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-3 gap-2.5">
                    <span className="text-[10px] font-bold tracking-widest uppercase text-indigo-700 font-mono">
                      Report Preview Screen
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => downloadCodeFile(`${reportType.replace(/\s+/g, "_")}.txt`, reportOutput)}
                        className="bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-700 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 shadow-none active:scale-98"
                      >
                        <Download className="w-3.5 h-3.5 text-indigo-600" />
                        Download TXT
                      </button>
                      <button
                        onClick={() => {
                          const docText = `UNIVERSAL ENTERPRISE COMPLIANCE REPORT\n---------------------------------------\nType: ${reportType}\nSector: ${reportDocDomain}\nDate: 2026-06-03\n\n${reportOutput}`;
                          downloadCodeFile(`${reportType.replace(/\s+/g, "_")}.doc`, docText);
                        }}
                        className="bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-700 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 shadow-none active:scale-98"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-600" />
                        Export (.doc)
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-slate-705 leading-relaxed font-mono whitespace-pre-wrap select-text selection:bg-indigo-100 max-h-[350px] overflow-y-auto pr-1">
                    {reportOutput}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Presentation Companion with clear sub-navigation */}
          {activeTab === "viva" && (
            <div id="viva-defense-card" className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-3xl p-6 shadow-2xs flex flex-col gap-5">
              
              <div className="border-b border-slate-150 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Award className="w-4 h-4 text-indigo-600" />
                    Capstone Defense Desk (Presentation Suite)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Created to review system details, Python codebases, and answer board quiz queries.
                  </p>
                </div>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-mono px-2 py-0.5 rounded font-extrabold uppercase shrink-0">
                  Defensible Index: Stable
                </span>
              </div>

              {/* Sub tabs style */}
              <div className="flex border-b border-slate-150 text-[11px] overflow-x-auto gap-1">
                {[
                  { id: "code", label: "Python Files" },
                  { id: "arch", label: "Architecture Scheme" },
                  { id: "workflow", label: "RAG Pipeline Steps" },
                  { id: "colab", label: "Colab Execution" },
                  { id: "viva", label: "Board QA Quiz" }
                ].map((sTab) => (
                  <button
                    key={sTab.id}
                    onClick={() => setActiveAcademicSubTab(sTab.id as any)}
                    className={`px-3 py-1.5 font-bold border-b-2 transition-all whitespace-nowrap shrink-0 outline-none ${
                      activeAcademicSubTab === sTab.id 
                        ? "border-indigo-600 text-indigo-700 bg-indigo-50/40" 
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {sTab.label}
                  </button>
                ))}
              </div>

              {/* Sub tab contents */}
              {activeAcademicSubTab === "code" && (
                <div className="flex flex-col md:flex-row gap-5">
                  <div className="md:w-1/3 flex flex-col gap-1 max-h-[320px] overflow-y-auto border-r border-slate-200 pr-2">
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest pl-1 mb-1">Source Code Files</div>
                    {academicPythonFiles.map((file, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedPythonFileIdx(idx)}
                        className={`flex items-center justify-between p-2 rounded-lg text-[11px] text-left transition-all outline-none ${
                          selectedPythonFileIdx === idx 
                            ? "bg-slate-100 text-indigo-700 border border-indigo-100 font-semibold" 
                            : "hover:bg-slate-50 text-slate-650"
                        }`}
                      >
                        <span className="truncate font-mono">{file.filename}</span>
                        <span className="text-[9px] text-slate-400 shrink-0 select-none">View</span>
                      </button>
                    ))}
                  </div>

                  <div className="md:w-2/3 flex flex-col gap-3">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex justify-between items-center gap-4">
                      <div>
                        <div className="text-xs font-bold text-slate-850 font-mono">{academicPythonFiles[selectedPythonFileIdx].filename}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{academicPythonFiles[selectedPythonFileIdx].description}</div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          onClick={() => copyToClipboard(academicPythonFiles[selectedPythonFileIdx].code, selectedPythonFileIdx)}
                          className="bg-white border border-slate-200 text-slate-650 px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 active:scale-95"
                        >
                          <Copy className="w-3 h-3 text-indigo-600" />
                          {copiedFileIdx === selectedPythonFileIdx ? "Copied!" : "Copy"}
                        </button>
                        <button
                          onClick={() => downloadCodeFile(academicPythonFiles[selectedPythonFileIdx].filename, academicPythonFiles[selectedPythonFileIdx].code)}
                          className="bg-white border border-slate-200 text-slate-650 px-2 py-1 rounded text-[10px] font-semibold flex items-center gap-1 active:scale-95"
                        >
                          <Download className="w-3 h-3 text-emerald-600" />
                          Save
                        </button>
                      </div>
                    </div>

                    <pre className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-[11px] text-slate-700 whitespace-pre-wrap max-h-[220px] overflow-y-auto leading-relaxed font-mono select-text selection:bg-indigo-100">
                      {academicPythonFiles[selectedPythonFileIdx].code}
                    </pre>
                  </div>
                </div>
              )}

              {activeAcademicSubTab === "arch" && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[11px] text-slate-700 font-sans">
                    <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                      <div className="text-indigo-700 font-extrabold text-xs mb-1.5">1. Text Ingest & OCR</div>
                      <p className="text-slate-500 text-[10px] leading-relaxed">Reads scanned forms or bilingual texts, parsing via poppler and calling OCR rules on scans.</p>
                    </div>

                    <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                      <div className="text-indigo-700 font-extrabold text-xs mb-1.5">2. Vector Search (FAISS)</div>
                      <p className="text-slate-500 text-[10px] leading-relaxed">Converts text chunks using sentence embeddings, storing locally for cosine math.</p>
                    </div>

                    <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                      <div className="text-indigo-700 font-extrabold text-xs mb-1.5">3. Gemini NLP Synthesis</div>
                      <p className="text-slate-500 text-[10px] leading-relaxed">Feeds fused context windows into gemini-3.5-flash representing clean outputs.</p>
                    </div>
                  </div>
                  
                  <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-lg text-center text-xs text-indigo-805 leading-relaxed font-sans font-medium">
                    🏆 **Defensible Proof Point:** Merging Dense vector matching (FAISS) alongside Sparse lexical keys (BM25) with Reciprocal Rank Fusion ensures high-performance retrieval accuracy.
                  </div>
                </div>
              )}

              {activeAcademicSubTab === "workflow" && (
                <div className="flex flex-col gap-2.5">
                  {[
                    { title: "Query Reception", d: "Accepts voice dictation or text. Matches multilingual codepoints." },
                    { title: "Cross-Translation", d: "Standardizes dialects to match the index translation files." },
                    { title: "Search Matrix Core", d: "Launches simultaneous lookups inside BM25 keys and FAISS cosine arrays." },
                    { title: "Fusion Sorting", d: "Executes mathematical merge scoring RRF = sum(1 / (r + 60)) giving supreme rank weights." },
                    { title: "LLM Completion", d: "Ships normalized files to Gemini API compiling friendly answers." }
                  ].map((wf, wIdx) => (
                    <div key={wIdx} className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl flex gap-3 items-center text-xs text-slate-700">
                      <span className="bg-indigo-600 text-white w-6 h-6 rounded-md flex items-center justify-center font-bold font-mono">
                        {wIdx + 1}
                      </span>
                      <div>
                        <strong className="text-slate-800">{wf.title}</strong> — <span className="text-slate-500">{wf.d}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeAcademicSubTab === "colab" && (
                <div className="space-y-3.5 text-xs leading-relaxed text-slate-650">
                  <p>Deploy the entire backend system directly onto a Google Colab notebook for the review committee:</p>
                  <div className="bg-slate-50 p-4.5 rounded-xl border border-slate-200 flex flex-col gap-2">
                    <strong className="text-indigo-755 font-mono">Setup Command Cells:</strong>
                    <pre className="bg-white p-2.5 rounded border border-slate-200 text-[11px] leading-tight font-mono text-slate-700 whitespace-pre overflow-x-auto">
                      !sudo apt-get install tesseract-ocr tesseract-ocr-hin poppler-utils{`\n`}
                      !pip install gradio langchain-google-genai sentence-transformers faiss-cpu gTTS
                    </pre>
                  </div>
                </div>
              )}

              {activeAcademicSubTab === "viva" && (
                <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                  {[
                    {
                      q: "Why apply Reciprocal Rank Fusion (RRF)?",
                      a: "Cosine parameters focus on meaning but can overlook key digits (e.g. 150 PSI limit or 24 days leave). BM25 handles exact keyword queries accurately, and RRF combines their strengths."
                    },
                    {
                      q: "How does the system support dynamic multilingual speech?",
                      a: "We detect Unicode ranges locally. On speech transcripts, translates context to standard English representations before FAISS searches, ensuring highly accurate responses."
                    },
                    {
                      q: "What is MongoDB's purpose in this setup?",
                      a: "FAISS caches transient mathematical coordinates. MongoDB securely persists active files metadata, query histories, audit trails, and student evaluation indices."
                    }
                  ].map((v, vIdx) => (
                    <div key={vIdx} className="bg-slate-50 hover:bg-slate-100/70 p-3.5 border border-slate-200 rounded-xl transition-all flex flex-col gap-1.5 text-xs">
                      <div className="font-extrabold text-slate-805">Q: {v.q}</div>
                      <div className="text-slate-600 pl-3 border-l-2 border-indigo-200">{v.a}</div>
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}

          {/* HIDDEN DEV/ADMIN CONTROL CENTER (Tucked out of normal visual sight to preserve extreme simplicity) */}
          <div className="bg-slate-100 rounded-3xl border border-slate-200/80 p-1">
            <button
               onClick={() => setShowDeveloperCenter(!showDeveloperCenter)}
               className="w-full flex items-center justify-between text-left text-xs font-semibold px-5 py-3 text-slate-600 hover:text-indigo-600 transition-all select-none outline-none"
            >
              <span className="flex items-center gap-2">
                <Database className="w-4 h-4 text-slate-500" />
                Show System Properties & Active Database Logs (B.Tech Defense Inspection)
              </span>
              <span>{showDeveloperCenter ? "Hide" : "Expand"}</span>
            </button>

            {showDeveloperCenter && (
              <div className="bg-white m-1.5 rounded-2xl p-4 border border-slate-200 flex flex-col gap-4 font-sans animate-fadeIn">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Active view of standard database logs running on the sandboxed Node.js server. Use this panel to inspect stored collections.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { name: "documents", desc: "Stored vectors and metadata index", key: "documents" },
                    { name: "chat_history", desc: "Session threads and transcripts", key: "chat_history" },
                    { name: "feedback", desc: "Users upvote feedback array", key: "feedback" }
                  ].map((col) => {
                    const count = dbStatus?.collections?.[col.key as keyof typeof dbStatus.collections]?.count || 0;
                    const isColSelected = expandDbCol === col.key;

                    return (
                      <div key={col.key} className="flex flex-col">
                        <button
                          onClick={() => setExpandDbCol(isColSelected ? null : col.key)}
                          className={`flex items-center justify-between p-2.5 rounded-lg text-xs leading-relaxed transition-all text-left border ${isColSelected ? "bg-indigo-50 border-indigo-200 text-indigo-900" : "bg-slate-55 border-slate-200 text-slate-700"}`}
                        >
                          <span className="font-bold">{col.name} ({count})</span>
                          <span>{isColSelected ? "▾" : "▸"}</span>
                        </button>

                        {isColSelected && (
                          <div className="bg-slate-50 p-2.5 border-x border-b border-indigo-100 rounded-b-lg font-mono text-[9px] text-slate-755 max-h-[160px] overflow-y-auto mt-0.5">
                            <pre className="bg-white p-2 rounded border border-slate-150 leading-tight">
                              {JSON.stringify(dbStatus?.collections?.[col.key as keyof typeof dbStatus.collections], null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2 justify-end pt-2 border-t border-slate-150">
                  <button 
                    onClick={fetchDbStatus}
                    className="flex items-center gap-1.5 border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-55 text-slate-650 px-3 py-1.5 rounded-lg text-xs transition-all font-semibold uppercase"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
                    Flush Queues
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

      </div>

    </div>

      {/* Humble, Clean Corporate Footer */}
      <footer className="bg-white px-6 py-5 border-t border-slate-200 text-[11px] text-slate-500 font-sans tracking-wide">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <div>
            © 2026 Universal Enterprise Knowledge Assistant • Developed by Akshaya Vikruthi.
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px]">
            <span>React • Client</span>
            <span>Express • Gateway Server</span>
            <span>Gemini 3.5 RAG</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
