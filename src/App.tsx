import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Video as VideoIcon, 
  Facebook, 
  Chrome, 
  Loader2, 
  Download, 
  Copy,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  History,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  generateAdCopy, 
  generateAdImage, 
  generateAdVideo, 
  generateAdScript, 
  generateAvatarImage, 
  optimizeAdCopy,
  optimizeAdImage,
  optimizeAdScript,
  AdCopy 
} from './services/gemini';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const AVATAR_CUSTOM_OPTIONS = {
  ethnicity: ['东亚', '欧美', '非洲', '南亚', '中东', '拉美', '东南亚'],
  gender: ['男性', '女性', '中性'],
  age: ['青年', '中年', '老年'],
  clothing: ['商务西装', '休闲T恤', '运动装', '职业装', '时尚大衣', '简约衬衫', '高级礼服'],
  hairstyle: ['短发', '长发', '卷发', '扎发', '寸头', '波浪发', '大波浪', '平头']
};

const INDUSTRIES = ['通用', '美妆护肤', '数码科技', '餐饮美食', '服装服饰', '家居生活', '教育培训', '金融理财', '旅游出行'];

export default function App() {
  const [description, setDescription] = useState('');
  const [selectedType, setSelectedType] = useState<'copy' | 'image' | 'video' | 'script'>('copy');
  
  // New States for Avatar and Script
  const [avatarImage, setAvatarImage] = useState<string | null>(null);
  const [avatarPrompt, setAvatarPrompt] = useState('');
  const [generatingAvatar, setGeneratingAvatar] = useState(false);
  
  // Avatar Customization States
  const [customEthnicity, setCustomEthnicity] = useState('东亚');
  const [customGender, setCustomGender] = useState('女性');
  const [customAge, setCustomAge] = useState('青年');
  const [customClothing, setCustomClothing] = useState('商务西装');
  const [customHairstyle, setCustomHairstyle] = useState('长发');
  const [industry, setIndustry] = useState('通用');

  const [scripts, setScripts] = useState<string[]>([]);
  const [selectedScriptIndex, setSelectedScriptIndex] = useState(0);
  const [scriptRequirement, setScriptRequirement] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copy, setCopy] = useState<AdCopy | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [video, setVideo] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'copy' | 'image' | 'video' | 'script'>('copy');

  // Optimization States
  const [optimizationPrompt, setOptimizationPrompt] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);

  // History State
  const [history, setHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    const savedHistory = localStorage.getItem('ad_history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  const saveToHistory = (item: any) => {
    const newItem = { ...item, id: Date.now() };
    const newHistory = [newItem, ...history].slice(0, 20);
    setHistory(newHistory);
    localStorage.setItem('ad_history', JSON.stringify(newHistory));
  };

  const handleGenerate = async () => {
    if (!description.trim()) return;

    setLoading(true);
    setError(null);
    
    try {
      if (selectedType === 'copy') {
        setCopy(null);
        const res = await generateAdCopy(description, industry);
        setCopy(res);
        setActiveTab('copy');
        saveToHistory({ type: 'copy', data: res, description, industry, timestamp: new Date().toISOString() });
      } else if (selectedType === 'script') {
        setScripts([]);
        setSelectedScriptIndex(0);
        const res = await generateAdScript(description, scriptRequirement, industry);
        setScripts(res);
        setActiveTab('script');
        saveToHistory({ type: 'script', data: res, description, industry, timestamp: new Date().toISOString() });
      } else if (selectedType === 'image') {
        setImages([]);
        setSelectedImageIndex(0);
        const res = await generateAdImage(description, industry);
        setImages(res);
        setActiveTab('image');
        saveToHistory({ type: 'image', data: res, description, industry, timestamp: new Date().toISOString() });
      } else if (selectedType === 'video') {
        setVideo(null);
        const currentScript = scripts[selectedScriptIndex] || "";
        const res = await generateAdVideo(description, avatarImage || undefined, currentScript);
        setVideo(res);
        setActiveTab('video');
        saveToHistory({ type: 'video', data: res, description, industry, timestamp: new Date().toISOString() });
      }
    } catch (err: any) {
      setError(err.message || '生成过程中发生错误。');
    } finally {
      setLoading(false);
    }
  };

  const handleOptimize = async () => {
    if (!optimizationPrompt.trim()) return;
    
    setIsOptimizing(true);
    setError(null);
    
    try {
      if (activeTab === 'copy' && copy) {
        const res = await optimizeAdCopy(copy, optimizationPrompt, industry);
        setCopy(res);
      } else if (activeTab === 'script' && scripts.length > 0) {
        const res = await optimizeAdScript(scripts[selectedScriptIndex], optimizationPrompt, industry);
        const newScripts = [...scripts];
        newScripts[selectedScriptIndex] = res;
        setScripts(newScripts);
      } else if (activeTab === 'image' && images.length > 0) {
        const res = await optimizeAdImage(images[selectedImageIndex], optimizationPrompt, industry);
        const newImages = [...images];
        newImages[selectedImageIndex] = res;
        setImages(newImages);
      } else if (activeTab === 'video') {
        // For video, we just re-generate with the optimization prompt as additional context
        const currentScript = scripts[selectedScriptIndex] || "";
        const res = await generateAdVideo(`${description} (优化要求: ${optimizationPrompt})`, avatarImage || undefined, currentScript);
        setVideo(res);
      }
      setOptimizationPrompt('');
    } catch (err: any) {
      setError('优化失败：' + err.message);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleGenerateAvatar = async () => {
    setGeneratingAvatar(true);
    try {
      const fullPrompt = `一位${customAge}的${customEthnicity}${customGender}，穿着${customClothing}，发型是${customHairstyle}。${avatarPrompt}`;
      const res = await generateAvatarImage(fullPrompt);
      setAvatarImage(res);
    } catch (err: any) {
      setError('数字人形象生成失败：' + err.message);
    } finally {
      setGeneratingAvatar(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-orange-500/30">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-black" />
            </div>
            <span className="font-bold text-xl tracking-tight">智能广告素材专家</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className="text-xs font-medium uppercase tracking-widest text-white/50 hover:text-white transition-colors flex items-center gap-2"
            >
              <History className="w-4 h-4" />
              历史记录
            </button>
            <button 
              onClick={() => window.aistudio?.openSelectKey()}
              className="text-xs font-medium uppercase tracking-widest text-white/50 hover:text-white transition-colors"
            >
              API 设置
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Input Section */}
          <section className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl font-bold tracking-tighter leading-none">
                秒级生成 <br />
                <span className="text-orange-500">广告素材。</span>
              </h1>
              <p className="text-white/60 text-lg max-w-md">
                输入您的产品详情，选择需要的素材类型，让 AI 为您打造高转化率的营销内容。
              </p>
            </div>

            <div className="space-y-6 bg-white/5 p-8 rounded-3xl border border-white/10">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-white/40">选择生成类型</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => setSelectedType('copy')}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 py-4 rounded-xl border transition-all",
                      selectedType === 'copy' 
                        ? "bg-orange-500/10 border-orange-500 text-orange-500" 
                        : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                    )}
                  >
                    <Copy className="w-5 h-5" />
                    <span className="text-[10px] font-bold">广告文案</span>
                  </button>
                  <button
                    onClick={() => setSelectedType('script')}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 py-4 rounded-xl border transition-all",
                      selectedType === 'script' 
                        ? "bg-orange-500/10 border-orange-500 text-orange-500" 
                        : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                    )}
                  >
                    <FileText className="w-5 h-5" />
                    <span className="text-[10px] font-bold">口播脚本</span>
                  </button>
                  <button
                    onClick={() => setSelectedType('image')}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 py-4 rounded-xl border transition-all",
                      selectedType === 'image' 
                        ? "bg-orange-500/10 border-orange-500 text-orange-500" 
                        : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                    )}
                  >
                    <ImageIcon className="w-5 h-5" />
                    <span className="text-[10px] font-bold">图片素材</span>
                  </button>
                  <button
                    onClick={() => setSelectedType('video')}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 py-4 rounded-xl border transition-all",
                      selectedType === 'video' 
                        ? "bg-orange-500/10 border-orange-500 text-orange-500" 
                        : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                    )}
                  >
                    <VideoIcon className="w-5 h-5" />
                    <span className="text-[10px] font-bold">一口播视频</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-white/40">选择行业</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all"
                >
                  {INDUSTRIES.map(ind => <option key={ind} value={ind} className="bg-[#1a1a1a]">{ind}</option>)}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-white/40">产品描述</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="例如：一款专为数字游民设计的优质皮革背包，带有隐藏口袋和防水拉链..."
                  className="w-full h-24 bg-white/5 border border-white/10 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all resize-none"
                />
              </div>

              {/* Script/Video Specific Options */}
              <AnimatePresence>
                {(selectedType === 'video' || selectedType === 'script') && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="space-y-6 pt-4 border-t border-white/10 overflow-hidden"
                  >
                    {selectedType === 'video' && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold uppercase tracking-widest text-white/40">人物形象 (数字人)</label>
                          <label className="text-[10px] font-bold text-orange-500 hover:text-orange-400 cursor-pointer flex items-center gap-1">
                            <Download className="w-3 h-3" />
                            上传本地形象
                            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                          </label>
                        </div>
                        
                        {/* Custom Avatar Generation */}
                        <div className="space-y-4 bg-white/5 p-4 rounded-2xl border border-white/10">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] text-white/40 uppercase font-bold">人种</label>
                              <select 
                                value={customEthnicity} 
                                onChange={(e) => setCustomEthnicity(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500/50"
                              >
                                {AVATAR_CUSTOM_OPTIONS.ethnicity.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] text-white/40 uppercase font-bold">性别</label>
                              <select 
                                value={customGender} 
                                onChange={(e) => setCustomGender(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500/50"
                              >
                                {AVATAR_CUSTOM_OPTIONS.gender.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] text-white/40 uppercase font-bold">年龄</label>
                              <select 
                                value={customAge} 
                                onChange={(e) => setCustomAge(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500/50"
                              >
                                {AVATAR_CUSTOM_OPTIONS.age.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] text-white/40 uppercase font-bold">发型</label>
                              <select 
                                value={customHairstyle} 
                                onChange={(e) => setCustomHairstyle(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500/50"
                              >
                                {AVATAR_CUSTOM_OPTIONS.hairstyle.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                            </div>
                            <div className="col-span-2 space-y-1">
                              <label className="text-[10px] text-white/40 uppercase font-bold">服饰</label>
                              <select 
                                value={customClothing} 
                                onChange={(e) => setCustomClothing(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500/50"
                              >
                                {AVATAR_CUSTOM_OPTIONS.clothing.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                              </select>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className="text-[10px] text-white/40 uppercase font-bold">补充描述 (可选)</label>
                            <div className="flex gap-2">
                              <input 
                                type="text"
                                value={avatarPrompt}
                                onChange={(e) => setAvatarPrompt(e.target.value)}
                                placeholder="例如：戴着金边眼镜，背景是现代办公室"
                                className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500/50"
                              />
                            </div>
                          </div>

                          <button
                            onClick={handleGenerateAvatar}
                            disabled={generatingAvatar}
                            className="w-full py-2.5 bg-white/10 hover:bg-white/20 disabled:opacity-50 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center gap-2"
                          >
                            {generatingAvatar ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                            {generatingAvatar ? '正在定制形象...' : '生成定制数字人'}
                          </button>
                        </div>

                        {avatarImage && (
                          <div className="space-y-2">
                            <div className="aspect-[3/4] w-24 rounded-xl overflow-hidden border border-orange-500/50 relative group">
                              <img src={avatarImage} alt="Avatar Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              <button 
                                onClick={() => setAvatarImage(null)}
                                className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold"
                              >
                                清除
                              </button>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-orange-500">
                              <CheckCircle2 className="w-3 h-3" />
                              已选择形象
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase tracking-widest text-white/40">口播稿内容</label>
                      </div>
                      <textarea
                        value={scripts[selectedScriptIndex] || ''}
                        onChange={(e) => {
                          const newScripts = [...scripts];
                          newScripts[selectedScriptIndex] = e.target.value;
                          setScripts(newScripts);
                        }}
                        placeholder={selectedType === 'script' ? "点击下方按钮由 AI 生成脚本，或在此输入..." : "输入您的口播稿，或先选择“口播脚本”类型由 AI 生成..."}
                        className="w-full h-24 bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all resize-none"
                      />
                      {scripts.length > 1 && (
                        <div className="flex gap-2">
                          {scripts.map((_, idx) => (
                            <button
                              key={idx}
                              onClick={() => setSelectedScriptIndex(idx)}
                              className={cn(
                                "px-3 py-1 rounded-full text-[10px] font-bold transition-all",
                                selectedScriptIndex === idx ? "bg-orange-500 text-black" : "bg-white/5 text-white/40 hover:bg-white/10"
                              )}
                            >
                              版本 {idx + 1}
                            </button>
                          ))}
                        </div>
                      )}
                      <input 
                        type="text"
                        value={scriptRequirement}
                        onChange={(e) => setScriptRequirement(e.target.value)}
                        placeholder="脚本特殊要求 (可选，如：幽默风趣、专业严谨)"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500/50"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                onClick={handleGenerate}
                disabled={loading || !description}
                className="w-full py-4 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold rounded-2xl flex items-center justify-center gap-2 transition-all group"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                {selectedType === 'copy' ? '生成广告文案' : 
                 selectedType === 'script' ? '生成口播脚本' :
                 selectedType === 'image' ? '生成图片素材' : 
                 '生成一口播视频'}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              {error && (
                <div className="flex items-center gap-2 text-red-400 bg-red-400/10 p-4 rounded-xl border border-red-400/20">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p className="text-sm">{error}</p>
                </div>
              )}
            </div>
          </section>

          {/* Preview Section */}
          <section className="relative min-h-[600px]">
            <AnimatePresence mode="wait">
              {showHistory ? (
                <motion.div
                  key="history"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="absolute inset-0 bg-black/40 backdrop-blur-xl border border-white/10 rounded-[40px] p-8 overflow-y-auto z-10"
                >
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <History className="w-5 h-5 text-orange-500" />
                      历史记录
                    </h3>
                    <button 
                      onClick={() => setShowHistory(false)}
                      className="p-2 hover:bg-white/10 rounded-full transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  
                  {history.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-white/20 py-20">
                      <History className="w-12 h-12 mb-4" />
                      <p>暂无历史记录</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {history.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setDescription(item.description);
                            setIndustry(item.industry);
                            if (item.type === 'copy') {
                              setCopy(item.data);
                              setActiveTab('copy');
                            } else if (item.type === 'image') {
                              setImages(item.data);
                              setSelectedImageIndex(0);
                              setActiveTab('image');
                            } else if (item.type === 'script') {
                              setScripts(item.data);
                              setSelectedScriptIndex(0);
                              setActiveTab('script');
                            } else if (item.type === 'video') {
                              setVideo(item.data);
                              setActiveTab('video');
                            }
                            setShowHistory(false);
                          }}
                          className="w-full text-left p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-all group relative"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-orange-500">
                              {item.type === 'copy' ? '广告文案' : item.type === 'image' ? '图片素材' : item.type === 'script' ? '口播脚本' : '视频'}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-white/20">
                                {new Date(item.timestamp).toLocaleString()}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const newHistory = history.filter(h => h.id !== item.id);
                                  setHistory(newHistory);
                                  localStorage.setItem('ad_history', JSON.stringify(newHistory));
                                }}
                                className="p-1 hover:bg-red-500/20 rounded text-white/20 hover:text-red-500 transition-colors"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          
                          <div className="flex gap-4">
                            {item.type === 'image' && item.data?.[0] && (
                              <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-white/10">
                                <img src={item.data[0]} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              </div>
                            )}
                            {item.type === 'copy' && (
                              <div className="w-16 h-16 rounded-lg bg-white/5 flex items-center justify-center shrink-0 border border-white/10">
                                <Copy className="w-6 h-6 text-white/20" />
                              </div>
                            )}
                            {item.type === 'script' && (
                              <div className="w-16 h-16 rounded-lg bg-white/5 flex items-center justify-center shrink-0 border border-white/10">
                                <FileText className="w-6 h-6 text-white/20" />
                              </div>
                            )}
                            {item.type === 'video' && (
                              <div className="w-16 h-16 rounded-lg bg-white/5 flex items-center justify-center shrink-0 border border-white/10">
                                <VideoIcon className="w-6 h-6 text-white/20" />
                              </div>
                            )}
                            
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium line-clamp-1 mb-1">{item.description}</p>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-[10px] px-2 py-0.5 bg-white/10 rounded text-white/40">{item.industry}</span>
                              </div>
                              {item.type === 'copy' && item.data?.headline && (
                                <p className="text-[10px] text-white/40 line-clamp-1 italic">"{item.data.headline}"</p>
                              )}
                              {item.type === 'script' && item.data?.[0] && (
                                <p className="text-[10px] text-white/40 line-clamp-1 italic">"{item.data[0]}"</p>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : null}

              {!copy && images.length === 0 && !video && scripts.length === 0 && !loading && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-white/10 rounded-[40px]"
                >
                  <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
                    <Sparkles className="w-10 h-10 text-white/20" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">预览区域</h3>
                  <p className="text-white/40">填写详情并选择类型以生成您的素材。</p>
                </motion.div>
              )}

              {(copy || images.length > 0 || video || scripts.length > 0 || loading) && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/5 border border-white/10 rounded-[40px] overflow-hidden flex flex-col h-full"
                >
                  {/* Tabs */}
                    <div className="flex border-b border-white/10">
                      <button
                        onClick={() => setActiveTab('copy')}
                        className={cn(
                          "flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all",
                          activeTab === 'copy' ? "bg-white/10 text-orange-500" : "text-white/40 hover:text-white"
                        )}
                      >
                        广告文案
                      </button>
                      <button
                        onClick={() => setActiveTab('script')}
                        className={cn(
                          "flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all",
                          activeTab === 'script' ? "bg-white/10 text-orange-500" : "text-white/40 hover:text-white"
                        )}
                      >
                        口播脚本
                      </button>
                      <button
                        onClick={() => setActiveTab('image')}
                        className={cn(
                          "flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all",
                          activeTab === 'image' ? "bg-white/10 text-orange-500" : "text-white/40 hover:text-white"
                        )}
                      >
                        图片素材
                      </button>
                      <button
                        onClick={() => setActiveTab('video')}
                        className={cn(
                          "flex-1 py-4 text-[10px] font-bold uppercase tracking-widest transition-all",
                          activeTab === 'video' ? "bg-white/10 text-orange-500" : "text-white/40 hover:text-white"
                        )}
                      >
                        一口播视频
                      </button>
                    </div>

                  {/* Content Area */}
                  <div className="flex-1 p-8 overflow-y-auto">
                    {loading ? (
                      <div className="h-full flex flex-col items-center justify-center gap-4">
                        <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
                        <p className="text-white/40 animate-pulse">正在为您精心打造...</p>
                        {selectedType === 'video' && <p className="text-xs text-white/20">视频生成可能需要较长时间</p>}
                      </div>
                    ) : (
                      <>
                        {activeTab === 'copy' && (
                          copy ? (
                            <div className="space-y-8">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">标题</label>
                                  <button className="p-1 hover:bg-white/10 rounded transition-colors"><Copy className="w-3 h-3 text-white/40" /></button>
                                </div>
                                <p className="text-2xl font-bold tracking-tight">{copy.headline}</p>
                              </div>
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">广告正文</label>
                                  <button className="p-1 hover:bg-white/10 rounded transition-colors"><Copy className="w-3 h-3 text-white/40" /></button>
                                </div>
                                <p className="text-white/70 leading-relaxed">{copy.primaryText}</p>
                              </div>
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">描述</label>
                                  <button className="p-1 hover:bg-white/10 rounded transition-colors"><Copy className="w-3 h-3 text-white/40" /></button>
                                </div>
                                <p className="text-sm text-white/50">{copy.description}</p>
                              </div>
                              <div className="pt-4">
                                <div className="inline-flex items-center gap-2 px-6 py-3 bg-white text-black font-bold rounded-full text-sm">
                                  {copy.callToAction}
                                  <ArrowRight className="w-4 h-4" />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center text-white/20">
                              <Copy className="w-12 h-12 mb-4" />
                              <p>未生成文案</p>
                            </div>
                          )
                        )}

                        {activeTab === 'script' && (
                          scripts.length > 0 ? (
                            <div className="space-y-6">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">口播脚本内容</label>
                                  <div className="flex gap-2">
                                    {scripts.map((_, idx) => (
                                      <button
                                        key={idx}
                                        onClick={() => setSelectedScriptIndex(idx)}
                                        className={cn(
                                          "px-2 py-0.5 rounded text-[10px] font-bold transition-all",
                                          selectedScriptIndex === idx ? "bg-orange-500 text-black" : "bg-white/5 text-white/40 hover:bg-white/10"
                                        )}
                                      >
                                        V{idx + 1}
                                      </button>
                                    ))}
                                    <button 
                                      onClick={() => {
                                        navigator.clipboard.writeText(scripts[selectedScriptIndex]);
                                      }}
                                      className="flex items-center gap-1 px-2 py-1 bg-white/5 hover:bg-white/10 rounded text-[10px] text-white/60 transition-colors"
                                    >
                                      <Copy className="w-3 h-3" />
                                      复制
                                    </button>
                                  </div>
                                </div>
                                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-white/80 leading-relaxed whitespace-pre-wrap italic">
                                  "{scripts[selectedScriptIndex]}"
                                </div>
                              </div>
                              <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl">
                                <p className="text-xs text-orange-500/80">
                                  提示：此脚本将作为视频生成的口播内容。您可以直接在左侧面板修改它。
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center text-white/20">
                              <Copy className="w-12 h-12 mb-4" />
                              <p>未生成口播脚本</p>
                            </div>
                          )
                        )}

                        {activeTab === 'image' && (
                          images.length > 0 ? (
                            <div className="space-y-6">
                              <div className="aspect-square rounded-2xl overflow-hidden border border-white/10 bg-black">
                                <img src={images[selectedImageIndex]} alt="Generated Ad" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              </div>
                              <div className="flex gap-2 overflow-x-auto pb-2">
                                {images.map((img, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => setSelectedImageIndex(idx)}
                                    className={cn(
                                      "w-16 h-16 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0",
                                      selectedImageIndex === idx ? "border-orange-500" : "border-transparent opacity-50 hover:opacity-100"
                                    )}
                                  >
                                    <img src={img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  </button>
                                ))}
                              </div>
                              <div className="flex gap-4">
                                <a 
                                  href={images[selectedImageIndex]} 
                                  download={`ad-creative-${selectedImageIndex + 1}.png`}
                                  className="flex-1 py-3 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center gap-2 font-bold transition-all"
                                >
                                  <Download className="w-4 h-4" />
                                  下载图片
                                </a>
                              </div>
                            </div>
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center text-white/20">
                              <ImageIcon className="w-12 h-12 mb-4" />
                              <p>未生成图片</p>
                            </div>
                          )
                        )}

                        {activeTab === 'video' && (
                          video ? (
                            <div className="space-y-6 h-full flex flex-col">
                              <div className="aspect-[9/16] max-h-[500px] mx-auto rounded-2xl overflow-hidden border border-white/10 bg-black">
                                <video src={video} controls className="w-full h-full object-cover" />
                              </div>
                              <div className="flex gap-4">
                                <a 
                                  href={video} 
                                  download="ad-video.mp4"
                                  className="flex-1 py-3 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center gap-2 font-bold transition-all"
                                >
                                  <Download className="w-4 h-4" />
                                  下载视频
                                </a>
                              </div>
                            </div>
                          ) : (
                            <div className="h-full flex flex-col items-center justify-center text-white/20">
                              <VideoIcon className="w-12 h-12 mb-4" />
                              <p>未生成视频</p>
                            </div>
                          )
                        )}

                        {/* Optimization Input */}
                        {((activeTab === 'copy' && copy) || 
                          (activeTab === 'script' && scripts.length > 0) || 
                          (activeTab === 'image' && images.length > 0) || 
                          (activeTab === 'video' && video)) && !loading && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-8 pt-8 border-t border-white/10 space-y-4"
                          >
                            <div className="flex items-center gap-2 text-orange-500">
                              <Sparkles className="w-4 h-4" />
                              <span className="text-xs font-bold uppercase tracking-widest">持续优化素材</span>
                            </div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={optimizationPrompt}
                                onChange={(e) => setOptimizationPrompt(e.target.value)}
                                placeholder={`对当前的${activeTab === 'copy' ? '文案' : activeTab === 'script' ? '脚本' : activeTab === 'image' ? '图片' : '视频'}进行优化 (例如：更幽默、更专业...)`}
                                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all"
                                onKeyDown={(e) => e.key === 'Enter' && handleOptimize()}
                              />
                              <button
                                onClick={handleOptimize}
                                disabled={isOptimizing || !optimizationPrompt.trim()}
                                className="px-6 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-black font-bold rounded-xl text-sm transition-all flex items-center gap-2 whitespace-nowrap"
                              >
                                {isOptimizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                优化
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="max-w-7xl mx-auto px-4 py-12 border-t border-white/10">
        <div className="grid md:grid-cols-3 gap-8 text-white/40 text-sm">
          <div className="space-y-2">
            <h4 className="text-white font-bold uppercase tracking-widest text-xs">由 Gemini 驱动</h4>
            <p>使用最新的 Gemini 3 Flash 模型生成文案，Gemini 2.5 生成高质量图片。</p>
          </div>
          <div className="space-y-2">
            <h4 className="text-white font-bold uppercase tracking-widest text-xs">Veo 视频引擎</h4>
            <p>由 Google 的 Veo-3.1-fast 模型驱动的电影级视频生成。</p>
          </div>
          <div className="space-y-2">
            <h4 className="text-white font-bold uppercase tracking-widest text-xs">投放就绪</h4>
            <p>素材已针对信息流广告进行优化，支持一口播（Talking Head）视频风格。</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
