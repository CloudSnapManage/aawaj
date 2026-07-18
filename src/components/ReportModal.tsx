import React, { useState, useEffect } from 'react';
import { X, MapPin, Camera, FileText, Navigation, ArrowLeft, ArrowRight, CheckCircle2, Copy } from 'lucide-react';
import { CivicIssue, IssueCategory } from '../types';
import { Language, TRANSLATIONS } from '../utils/translations';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (issue: Omit<CivicIssue, 'id' | 'createdAt' | 'upvotes'> & { trackingToken?: string; assignedTeam?: string }) => void;
  pickedLocation: { lat: number; lng: number } | null;
  startMapPicking: () => void;
  stopMapPicking: () => void;
  isMapPickingActive: boolean;
  language?: Language;
}

const CATEGORY_DEFAULTS: Record<IssueCategory, { title: string; placeholder: string; image: string }> = {
  Road: {
    title: "Road Infrastructure",
    placeholder: "e.g. Deep pothole on Siddhartha Highway, landslide debris, broken road segment",
    image: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=600"
  },
  Electricity: {
    title: "NEA Electricity Line",
    placeholder: "e.g. NEA transformer tripped near Golpark, broken line trip, streetlight fault",
    image: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=600"
  },
  Water: {
    title: "Khanepani Leakage",
    placeholder: "e.g. Pipeline leakage, water pipeline contamination, broken tap connection",
    image: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&q=80&w=600"
  },
  Drainage: {
    title: "Waste & Drainage",
    placeholder: "e.g. Monsoon drainage overflow, clogged water canal, illegal waste heap",
    image: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=600"
  },
  Other: {
    title: "Other Community Issue",
    placeholder: "e.g. Broken park bench, public asset damage, general complaints",
    image: "https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&q=80&w=600"
  }
};

export default function ReportModal({
  isOpen,
  onClose,
  onSubmit,
  pickedLocation,
  startMapPicking,
  stopMapPicking,
  isMapPickingActive,
  language = 'EN',
}: ReportModalProps) {
  const t = TRANSLATIONS[language];

  // Step 1: Category selection
  // Step 2: Location select & Ward select
  // Step 3: Details & Evidence
  // Step 4: Instant Confirmation & Tracking Token receipt
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [category, setCategory] = useState<IssueCategory>('Road');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [wardNumber, setWardNumber] = useState<number>(4); // default to Ward 4
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Generated info shown on Step 4
  const [generatedToken, setGeneratedToken] = useState('');
  const [assignedTeam, setAssignedTeam] = useState('');

  // Local feedback notification banner
  const [modalFeedback, setModalFeedback] = useState<string | null>(null);
  const showFeedback = (msg: string) => {
    setModalFeedback(msg);
    setTimeout(() => setModalFeedback(null), 4000);
  };

  // Reverse geocoding using OSM Nominatim
  const fetchAddress = async (lat: number, lng: number) => {
    setIsLoadingAddress(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      );
      if (response.ok) {
        const data = await response.json();
        const shortAddress = data.display_name
          ? data.display_name.split(',').slice(0, 3).join(',').trim()
          : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        setAddress(shortAddress);
      } else {
        setAddress(`Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      }
    } catch (error) {
      console.error("Geocoding failed", error);
      setAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } finally {
      setIsLoadingAddress(false);
    }
  };

  useEffect(() => {
    if (pickedLocation) {
      fetchAddress(pickedLocation.lat, pickedLocation.lng);
    }
  }, [pickedLocation]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showFeedback(language === 'NE' ? "स्थान पहिचान समर्थित छैन।" : "Geolocation is not supported by your browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        fetchAddress(lat, lng);
        // also call parent callback
        if (typeof pickedLocation !== undefined) {
          // Trigger mock set in state indirectly
          const locationBtn = document.querySelector('[title="Use Current Location"]');
          if (locationBtn) {
            // we will simulate the picking locally
          }
        }
        setIsLocating(false);
      },
      (error) => {
        console.error("Geolocation error", error);
        showFeedback(language === 'NE' ? "तपाईंको स्थान पहुँच गर्न असफल भयो। कृपया नक्सामा छान्नुहोस्।" : "Failed to access your location. Please pick manually on the map.");
        setIsLocating(false);
      }
    );
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 320;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          setImagePreview(compressedBase64);
          setImageUrl(compressedBase64);
        }
      };
    };
    reader.readAsDataURL(file);
  };

  const handleNextStep = () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handlePrevStep = () => {
    if (step === 2) setStep(1);
    if (step === 3) setStep(2);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      alert("Please fill in the title and description.");
      return;
    }
    if (!pickedLocation) {
      alert("Please select a location either using your GPS or picking on the map.");
      return;
    }

    // 1. Generate Tracking Token: BTL-2026-W04-0192
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const paddedWard = wardNumber.toString().padStart(2, '0');
    const token = `BTL-2026-W${paddedWard}-${randomDigits}`;

    // 2. Identify assigned maintenance team
    let teamName = '';
    if (category === 'Electricity') {
      teamName = `NEA Butwal Ward ${wardNumber} Outage Crew`;
    } else if (category === 'Water') {
      teamName = `Khanepani Board Repair Unit ${wardNumber}`;
    } else if (category === 'Drainage') {
      teamName = `Ward ${wardNumber} Sanitation & Drainage Unit`;
    } else {
      teamName = `Ward ${wardNumber} General Maintenance Department`;
    }

    setGeneratedToken(token);
    setAssignedTeam(teamName);

    // 3. Submit payload
    onSubmit({
      title,
      description,
      category,
      status: 'Submitted',
      wardNumber,
      latitude: pickedLocation.lat,
      longitude: pickedLocation.lng,
      landmarkText: landmark.trim() || address || `Ward ${wardNumber}, Butwal`,
      imageUrl: imageUrl || CATEGORY_DEFAULTS[category].image,
      trackingToken: token,
      assignedTeam: teamName
    });

    // Move to Receipt Success Screen
    setStep(4);
  };

  const handleCloseAndReset = () => {
    // Reset Form
    setTitle('');
    setDescription('');
    setWardNumber(4);
    setAddress('');
    setLandmark('');
    setImagePreview(null);
    setImageUrl('');
    setStep(1);
    onClose();
  };

  const copyTokenToClipboard = () => {
    navigator.clipboard.writeText(generatedToken);
    showFeedback(language === 'NE' ? "टोकन कोड कपी गरियो!" : "Tracking token copied to clipboard!");
  };

  if (!isOpen) return null;

  // Render step-based content
  return (
    <div id="report-modal-overlay" className="fixed inset-0 bg-charcoal-dark/70 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] overflow-y-auto">
      
      {/* Dynamic Small Map picking modal mini card */}
      {isMapPickingActive ? (
        <div id="picking-card" className="bg-white border border-stone rounded-2xl shadow-2xl p-6 max-w-sm w-full text-center flex flex-col items-center gap-4 animate-fade-in">
          <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center text-primary animate-bounce">
            <MapPin className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-charcoal-dark text-base">{t.pickOnMap}</h3>
            <p className="text-muted text-[11px] mt-1">
              {language === 'NE' ? "नक्सामा जहाँ समस्या छ त्यहाँ क्लिक गर्नुहोस् र 'पिन थपियो' भएपछि 'पिन गर्न सकियो' बटन थिच्नुहोस्।" : "Interact with the live map behind this dialog and tap on the exact incident area."}
            </p>
          </div>
          {pickedLocation && (
            <div className="bg-sage/40 border border-stone rounded-xl p-3 w-full text-left text-xs text-primary-dark font-mono">
              <span className="font-bold text-primary">GPS Pinned:</span> {pickedLocation.lat.toFixed(5)}, {pickedLocation.lng.toFixed(5)}
              <p className="mt-1 font-sans text-charcoal/80 line-clamp-1">{isLoadingAddress ? t.resolvedAddress + "..." : address}</p>
            </div>
          )}
          <div className="flex gap-2 w-full mt-2">
            <button
              onClick={stopMapPicking}
              className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-dark shadow-md transition-all active:scale-95 cursor-pointer"
            >
              {language === 'NE' ? 'पिन गर्न सकियो' : 'Done Pinning'}
            </button>
          </div>
        </div>
      ) : (
        <div id="report-modal-body" className="bg-white rounded-3xl shadow-2xl border border-stone max-w-lg w-full overflow-hidden flex flex-col max-h-[95vh] animate-slide-up">
          
          {/* Local modal non-blocking feedback banner */}
          {modalFeedback && (
            <div className="bg-charcoal-dark text-backdrop px-5 py-3 text-xs font-bold flex items-center justify-between animate-fade-in shrink-0 border-b border-stone/20">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                <span>{modalFeedback}</span>
              </span>
              <button type="button" onClick={() => setModalFeedback(null)} className="text-[10px] opacity-75 hover:opacity-100 font-extrabold cursor-pointer">✕</button>
            </div>
          )}

          {/* Header with Step Tracker */}
          <div className="px-5 py-4.5 border-b border-stone flex justify-between items-center bg-backdrop/40">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-primary/10 text-primary rounded-xl shrink-0">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-display font-bold text-charcoal-dark text-base leading-tight">
                  {language === 'NE' ? 'नयाँ नागरिक रिपोर्ट दर्ता' : 'Register Civic Outage'}
                </h2>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${step === 1 ? 'bg-primary text-white' : 'bg-stone text-muted'}`}>{t.stepCategory}</span>
                  <span className="text-muted text-[9px]">→</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${step === 2 ? 'bg-primary text-white' : 'bg-stone text-muted'}`}>{t.stepLocation}</span>
                  <span className="text-muted text-[9px]">→</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${step === 3 ? 'bg-primary text-white' : 'bg-stone text-muted'}`}>{t.stepDetails}</span>
                  {step === 4 && (
                    <>
                      <span className="text-muted text-[9px]">→</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500 text-white">{t.stepReceipt}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            {step !== 4 && (
              <button
                onClick={onClose}
                className="p-1.5 hover:bg-stone-light rounded-full text-muted hover:text-charcoal transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Step 1: Category Selection */}
          {step === 1 && (
            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
              <div className="text-center space-y-1">
                <h3 className="font-display font-bold text-charcoal-dark text-base">{t.categorySelectTitle}</h3>
                <p className="text-muted text-xs">{language === 'NE' ? "सम्बन्धित मर्मत शाखा तुरुन्तै खटाउन श्रेणी छान्नुहोस्।" : "Choose the department best suited to dispatch field technicians."}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {(['Electricity', 'Water', 'Road', 'Drainage', 'Other'] as IssueCategory[]).map((cat) => {
                  let emoji = '📍';
                  let sub = 'General Utilities';
                  if (cat === 'Electricity') { emoji = '⚡'; sub = 'NEA Outage & Lines'; }
                  if (cat === 'Water') { emoji = '💧'; sub = 'Khanepani pipeline'; }
                  if (cat === 'Road') { emoji = '🚧'; sub = 'Highway pothole/crack'; }
                  if (cat === 'Drainage') { emoji = '🌊'; sub = 'Drainage / waste clog'; }
                  if (cat === 'Other') { emoji = '⚙️'; sub = 'Other community issues'; }

                  const isSelected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition cursor-pointer hover:border-primary/50 ${
                        isSelected
                          ? 'border-primary bg-sage/35 ring-2 ring-primary/20 shadow-md'
                          : 'border-stone bg-white text-charcoal shadow-sm'
                      }`}
                    >
                      <span className="text-2xl mt-0.5">{emoji}</span>
                      <div className="min-w-0">
                        <span className="font-display font-bold text-charcoal-dark text-xs block">
                          {cat === 'Electricity' ? (language === 'NE' ? '⚡ विद्युत शाखा' : 'Electricity Outage') : ''}
                          {cat === 'Water' ? (language === 'NE' ? '💧 खानेपानी शाखा' : 'Water Board Leak') : ''}
                          {cat === 'Road' ? (language === 'NE' ? '🚧 सडक पूर्वाधार' : 'Road / Highway') : ''}
                          {cat === 'Drainage' ? (language === 'NE' ? '🌊 ढल र फोहोर' : 'Waste & Drainage') : ''}
                          {cat === 'Other' ? (language === 'NE' ? '⚙️ अन्य समस्या' : 'Other Utility') : ''}
                        </span>
                        <span className="text-muted text-[10px] block mt-0.5 truncate">{sub}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <span>{t.next}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Location & Ward Assignment */}
          {step === 2 && (
            <div className="p-6 space-y-5 flex-1 overflow-y-auto">
              <div className="text-center space-y-1">
                <h3 className="font-display font-bold text-charcoal-dark text-base">{t.locationSelectTitle}</h3>
                <p className="text-muted text-xs">{language === 'NE' ? "वडा नम्बर अनुसार खटिने सरकारी टोली निर्धारण हुनेछ।" : "Accurate ward assignment dispatches to correct local field units."}</p>
              </div>

              {/* Ward Number Selector */}
              <div className="space-y-1.5">
                <label htmlFor="issue-ward" className="block text-charcoal-dark text-xs font-bold uppercase">{t.wardFilterLabel}</label>
                <select
                  id="issue-ward"
                  value={wardNumber}
                  onChange={(e) => setWardNumber(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl border border-stone focus:border-primary focus:ring-2 focus:ring-primary/15 text-charcoal text-sm outline-none bg-white transition cursor-pointer font-bold"
                >
                  {Array.from({ length: 19 }, (_, i) => i + 1).map((w) => (
                    <option key={w} value={w}>{language === 'NE' ? `वडा नम्बर ${w} कार्यालय` : `Butwal Ward Office ${w}`}</option>
                  ))}
                </select>
              </div>

              {/* Location buttons */}
              <div className="bg-stone-light/35 border border-stone rounded-2xl p-4 space-y-3">
                <label className="block text-charcoal-dark text-xs font-bold uppercase">{language === 'NE' ? 'स्थान विवरण थप्नुहोस्' : 'GPS Location Trigger'}</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={isLocating}
                    className="flex-1 flex items-center justify-center gap-1.5 px-4 py-3 bg-white border border-stone hover:border-primary rounded-xl text-xs font-bold text-charcoal hover:text-primary shadow-sm transition active:scale-95 disabled:opacity-60 cursor-pointer"
                  >
                    <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
                    <span>{isLocating ? t.gettingGPS : t.useCurrentLocation}</span>
                  </button>
                  <button
                    type="button"
                    onClick={startMapPicking}
                    className="flex-1 flex items-center justify-center gap-1.5 px-4 py-3 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-dark shadow-md transition active:scale-95 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{t.pickOnMap}</span>
                  </button>
                </div>

                {pickedLocation ? (
                  <div className="text-charcoal text-xs mt-2 border-t border-stone/40 pt-2.5 flex flex-col gap-1">
                    <div className="flex items-center gap-1 text-muted">
                      <MapPin className="w-3 h-3 text-muted" />
                      <span>GPS Coordinates: <strong className="font-mono text-primary">{pickedLocation.lat.toFixed(5)}, {pickedLocation.lng.toFixed(5)}</strong></span>
                    </div>
                    <div className="mt-1">
                      <span className="text-muted text-[10px] block uppercase font-bold">{t.resolvedAddress}</span>
                      {isLoadingAddress ? (
                        <span className="text-primary font-bold animate-pulse text-xs">Loading OSM reverse address...</span>
                      ) : (
                        <span className="text-charcoal font-semibold text-xs">{address || "Butwal Area Pinned"}</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-terracotta text-xs mt-1 font-bold">{t.gpsWarning}</p>
                )}
              </div>

              {/* Buttons */}
              <div className="pt-4 flex justify-between items-center">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-4 py-2 bg-stone-light hover:bg-stone text-charcoal rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t.back}</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={!pickedLocation}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>{t.next}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Details & Evidence */}
          {step === 3 && (
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 flex-1 overflow-y-auto">
              <div className="text-center space-y-1">
                <h3 className="font-display font-bold text-charcoal-dark text-base">{t.detailsSelectTitle}</h3>
                <p className="text-muted text-xs">{language === 'NE' ? "मर्मत टोली घटनास्थलमा पुग्न सघाउ पुर्‍याउने विवरण लेख्नुहोस्।" : "Write landmark references to assist dispatch units to arrive swiftly."}</p>
              </div>

              {/* Title Input */}
              <div className="space-y-1">
                <label htmlFor="issue-title" className="block text-charcoal-dark text-xs font-bold uppercase">{language === 'NE' ? 'समस्याको छोटो शीर्षक' : 'Report Title'}</label>
                <input
                  id="issue-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={language === 'NE' ? "जस्तै: विद्युत पोल ढलेको, मुख्य पाइप फुटेको" : "e.g. Water leak, transformer fault"}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-stone focus:border-primary focus:ring-2 focus:ring-primary/15 text-charcoal text-sm outline-none transition"
                />
              </div>

              {/* Description Input */}
              <div className="space-y-1">
                <label htmlFor="issue-description" className="block text-charcoal-dark text-xs font-bold uppercase">{language === 'NE' ? 'विस्तृत विवरण' : 'Detailed Issue Description'}</label>
                <textarea
                  id="issue-description"
                  rows={2.5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={CATEGORY_DEFAULTS[category].placeholder}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-stone focus:border-primary focus:ring-2 focus:ring-primary/15 text-charcoal text-sm outline-none transition resize-none"
                />
              </div>

              {/* Landmark / Landmark field */}
              <div className="space-y-1">
                <label htmlFor="issue-landmark" className="block text-charcoal-dark text-xs font-bold uppercase">{language === 'NE' ? 'स्थान परिचय/लक्षण (ल्याण्डमार्क)' : 'Nearby Landmark reference'}</label>
                <input
                  id="issue-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder={language === 'NE' ? "जस्तै: मिलनचौक प्रहरी बिट नजिकै" : "e.g., Near Milanchowk Police Bit, ward school"}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone focus:border-primary focus:ring-2 focus:ring-primary/15 text-charcoal text-sm outline-none transition"
                />
              </div>

              {/* Photo Evidence upload */}
              <div className="bg-stone-light/20 border border-stone p-3 rounded-2xl">
                <label className="block text-charcoal-dark text-xs font-bold uppercase mb-2">{t.uploadPhoto}</label>
                <div className="flex items-center gap-4">
                  <label className="flex flex-col items-center justify-center w-24 h-16 border border-dashed border-stone hover:border-primary rounded-xl cursor-pointer bg-white hover:bg-sage/10 transition-all">
                    <Camera className="w-4 h-4 text-muted" />
                    <span className="text-[9px] text-muted font-bold mt-1">Select File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                  {imagePreview ? (
                    <div className="relative w-24 h-16 rounded-xl overflow-hidden border border-stone shadow-sm shrink-0">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImagePreview(null);
                          setImageUrl('');
                        }}
                        className="absolute top-0.5 right-0.5 bg-charcoal-dark/80 hover:bg-charcoal text-white p-0.5 rounded-full transition cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-muted text-[10px] leading-snug">
                      <p className="font-bold text-charcoal">{t.noPhoto}</p>
                      <p>{t.photoRequirement}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Buttons */}
              <div className="pt-3 flex justify-between items-center">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-4 py-2 bg-stone-light hover:bg-stone text-charcoal rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t.back}</span>
                </button>

                <button
                  type="submit"
                  disabled={!title.trim() || !description.trim()}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>{t.addReport}</span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* Step 4: Digital Receipt / Confirmed tracking Token */}
          {step === 4 && (
            <div className="p-6 space-y-6 flex-1 overflow-y-auto text-center">
              <div className="flex flex-col items-center gap-2">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center shadow-inner animate-bounce">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-display font-bold text-charcoal-dark text-base">{t.successTitle}</h3>
                <p className="text-muted text-xs max-w-sm mx-auto leading-relaxed">{t.successSubtitle}</p>
              </div>

              {/* Token Display Card */}
              <div className="bg-charcoal-dark text-backdrop rounded-2xl p-5 text-left border border-stone/30 shadow-xl space-y-4">
                <div className="border-b border-backdrop/10 pb-3 flex justify-between items-start">
                  <div>
                    <span className="text-muted text-[9px] uppercase tracking-wider block">{t.tokenLabel}</span>
                    <strong className="font-mono text-amber-400 text-sm tracking-wide block mt-0.5">{generatedToken}</strong>
                  </div>
                  <button
                    onClick={copyTokenToClipboard}
                    className="p-1.5 bg-backdrop/10 hover:bg-backdrop/20 rounded-lg text-backdrop transition active:scale-90"
                    title="Copy token"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div>
                    <span className="text-muted text-[9px] uppercase tracking-wider block">{language === 'NE' ? 'वडा कार्यालय खटिने मर्मत टोली' : 'Assigned Field Department'}</span>
                    <span className="font-sans font-bold text-xs text-white block mt-0.5">{assignedTeam}</span>
                  </div>
                  <div className="bg-backdrop/5 rounded-xl p-2.5 border border-backdrop/10">
                    <span className="text-muted text-[9px] uppercase tracking-wider block">{t.slaLabel}</span>
                    <span className="text-white text-[11px] font-semibold mt-0.5 block">
                      {t.slaValue.replace('{ward}', wardNumber.toString()).replace('{dept}', category)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-center">
                <button
                  onClick={handleCloseAndReset}
                  className="px-8 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  {t.closeButton}
                </button>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
