import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CivicIssue } from '../types';
import { NEPAL_CENTER } from '../mockData';
import HeatmapLayer from './HeatmapLayer';
import { 
  Flame, 
  Coins, 
  Layers, 
  Info, 
  X, 
  TrendingUp, 
  Navigation,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

// Fix for default Leaflet marker assets in Vite/React builds
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// Helper to determine status color
export const getStatusColor = (status: CivicIssue['status']) => {
  switch (status) {
    case 'Submitted': return '#F59E0B'; // Amber Yellow
    case 'Under Review': return '#EF4444'; // Hot Crimson Red
    case 'In Progress': return '#3B82F6'; // Info Blue
    case 'Resolved': return '#10B981'; // Success Emerald Green
    default: return '#6B7280';
  }
};

const getCategoryIconLabel = (category: CivicIssue['category']) => {
  switch (category) {
    case 'Road': return '🚧';
    case 'Electricity': return '⚡';
    case 'Water': return '💧';
    case 'Drainage': return '🌊';
    case 'Other': return '📍';
  }
};

// Custom interactive div icon maker
const createCustomIcon = (status: CivicIssue['status'], category: CivicIssue['category'], isSelected: boolean) => {
  const color = getStatusColor(status);
  const iconLabel = getCategoryIconLabel(category);
  const scale = isSelected ? 'scale-125 z-[1000]' : 'scale-100';
  const shadowOpacity = isSelected ? '0.4' : '0.25';

  return L.divIcon({
    html: `
      <div class="relative flex items-center justify-center transition-all duration-300 ${scale}">
        <!-- Pulse Effect -->
        ${status !== 'Resolved' ? `
          <div class="absolute w-10 h-10 rounded-full animate-ping pointer-events-none opacity-40" style="background-color: ${color};"></div>
        ` : ''}
        <!-- Core Marker Pin -->
        <div class="flex items-center justify-center w-8 h-8 rounded-full border-2 border-white shadow-lg text-sm select-none z-10" style="background-color: ${color}; box-shadow: 0 4px 8px rgba(0,0,0,${shadowOpacity});">
          ${iconLabel}
        </div>
        <!-- Pin Tail -->
        <div class="absolute -bottom-1 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[8px] z-0" style="border-t-color: ${color};"></div>
      </div>
    `,
    className: 'custom-leaflet-pin',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
  });
};

// Component to handle dynamic center and zoom changes synchronously
function UpdateMapCenter({ center, zoom }: { center: { lat: number; lng: number } | null; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView([center.lat, center.lng], zoom, { animate: true, duration: 1.5 });
    }
  }, [center, zoom, map]);
  return null;
}

// Component to handle clicks on the map for picking coordinates
interface MapClickHandlerProps {
  isPickingLocation: boolean;
  onLocationPicked: (lat: number, lng: number) => void;
}

function MapClickHandler({ isPickingLocation, onLocationPicked }: MapClickHandlerProps) {
  useMapEvents({
    click(e) {
      if (isPickingLocation) {
        onLocationPicked(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

const NEPAL_REGIONS = [
  { name: 'Nepal (All)', nameNe: 'नेपाल (सबै)', lat: 27.7172, lng: 85.3240, zoom: 7.5 },
  { name: 'Kathmandu Valley', nameNe: 'काठमाडौं उपत्यका', lat: 27.7120, lng: 85.3120, zoom: 12 },
  { name: 'Pokhara Lakes', nameNe: 'पोखरा लेकसाइड', lat: 28.2160, lng: 83.9570, zoom: 13 },
  { name: 'Butwal Lumbini', nameNe: 'बुटवल लुम्बिनी', lat: 27.7006, lng: 83.4484, zoom: 13 },
  { name: 'Biratnagar', nameNe: 'विराटनगर', lat: 26.4560, lng: 87.2800, zoom: 13 },
  { name: 'Bharatpur Chitwan', nameNe: 'भरतपुर चितवन', lat: 27.6890, lng: 84.4410, zoom: 13 },
];

const getRegionForIssue = (lat: number, lng: number) => {
  if (lat >= 27.5 && lat <= 27.9 && lng >= 85.0 && lng <= 85.5) return 'Kathmandu Valley';
  if (lat >= 28.0 && lat <= 28.4 && lng >= 83.8 && lng <= 84.2) return 'Pokhara Region';
  if (lat >= 27.5 && lat <= 27.8 && lng >= 83.3 && lng <= 83.7) return 'Butwal Region';
  if (lat >= 26.3 && lat <= 26.6 && lng >= 87.0 && lng <= 87.5) return 'Biratnagar Region';
  if (lat >= 27.5 && lat <= 27.8 && lng >= 84.2 && lng <= 84.6) return 'Bharatpur Region';
  return 'Other Regions';
};

interface MapScreenProps {
  issues: CivicIssue[];
  selectedIssue: CivicIssue | null;
  onSelectIssue: (issue: CivicIssue) => void;
  isPickingLocation: boolean;
  pickedLocation: { lat: number; lng: number } | null;
  onLocationPicked: (lat: number, lng: number) => void;
  isAdminMode: boolean;
  onUpdateStatus?: (issueId: string, newStatus: CivicIssue['status']) => void;
  language?: 'EN' | 'NE';
}

export default function MapScreen({
  issues,
  selectedIssue,
  onSelectIssue,
  isPickingLocation,
  pickedLocation,
  onLocationPicked,
  isAdminMode,
  onUpdateStatus,
  language = 'NE'
}: MapScreenProps) {
  // Layer states
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);
  const [showBudgetAdvisor, setShowBudgetAdvisor] = useState(false);

  // Map camera states
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(NEPAL_CENTER);
  const [zoomLevel, setZoomLevel] = useState<number>(7.5);

  // Sync camera when a specific issue is selected from the list feed
  useEffect(() => {
    if (selectedIssue) {
      setMapCenter({ lat: selectedIssue.latitude, lng: selectedIssue.longitude });
      setZoomLevel(15);
    }
  }, [selectedIssue]);

  // Sync camera when picking coordinates for reporting
  useEffect(() => {
    if (isPickingLocation && pickedLocation) {
      setMapCenter(pickedLocation);
      setZoomLevel(14);
    }
  }, [isPickingLocation, pickedLocation]);

  // Handle flying to region
  const handleFlyToRegion = (region: typeof NEPAL_REGIONS[0]) => {
    setMapCenter({ lat: region.lat, lng: region.lng });
    setZoomLevel(region.zoom);
  };

  // Dynamic Infrastructure Hotspots Analysis for Budget Allocation Advisor
  const computeHotspots = () => {
    const totalGlobalVotes = issues.reduce((sum, i) => sum + (i.upvotes || 0), 0);
    const regionData: Record<string, { count: number; votes: number; critical: number; issuesList: CivicIssue[] }> = {};

    issues.forEach(issue => {
      const region = getRegionForIssue(issue.latitude, issue.longitude);
      if (!regionData[region]) {
        regionData[region] = { count: 0, votes: 0, critical: 0, issuesList: [] };
      }
      regionData[region].count += 1;
      regionData[region].votes += issue.upvotes || 0;
      regionData[region].issuesList.push(issue);
      if (issue.status !== 'Resolved') {
        regionData[region].critical += 1;
      }
    });

    return Object.entries(regionData)
      .map(([name, data]) => {
        const voteShare = totalGlobalVotes > 0 ? (data.votes / totalGlobalVotes) * 100 : 0;
        let priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' = 'LOW';
        let priorityNe = 'कम';
        let colorClass = 'bg-stone-500 text-white';

        if (voteShare >= 35) {
          priority = 'CRITICAL';
          priorityNe = 'अति आवश्यक';
          colorClass = 'bg-red-500 text-white animate-pulse';
        } else if (voteShare >= 20) {
          priority = 'HIGH';
          priorityNe = 'उच्च';
          colorClass = 'bg-orange-500 text-white';
        } else if (voteShare >= 10) {
          priority = 'MEDIUM';
          priorityNe = 'मध्यम';
          colorClass = 'bg-amber-500 text-white';
        }

        return {
          name,
          issueCount: data.count,
          criticalCount: data.critical,
          totalVotes: data.votes,
          sharePercentage: Math.round(voteShare),
          priority,
          priorityNe,
          colorClass,
          issues: data.issuesList
        };
      })
      .sort((a, b) => b.totalVotes - a.totalVotes);
  };

  const calculatedHotspots = computeHotspots();

  return (
    <div id="map-screen-wrapper" className="relative w-full h-full min-h-[460px] md:h-full rounded-2xl overflow-hidden shadow-inner border border-stone">
      
      {/* Top Banner: Local Coordinate Picker HUD */}
      {isPickingLocation && (
        <div id="picking-overlay" className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000] bg-charcoal text-backdrop px-5 py-2.5 rounded-full text-xs font-semibold shadow-xl flex items-center gap-2 border border-stone/20 animate-bounce">
          <span>📍 {language === 'NE' ? "नक्सामा कुनै पनि स्थान थिचेर कोअर्डिनेट चयन गर्नुहोस्" : "Click anywhere on the map to pin issue coordinates"}</span>
        </div>
      )}

      {/* Floating City Hotspots Badge Swiper (Nepal Scope Switcher) */}
      <div className="absolute top-4 left-4 right-4 z-[999] flex gap-1.5 overflow-x-auto pb-2 scrollbar-none pointer-events-auto">
        {NEPAL_REGIONS.map((reg) => {
          const isKtm = reg.name.includes('Kathmandu');
          const isPkr = reg.name.includes('Pokhara');
          const isBtl = reg.name.includes('Butwal');
          const isBrt = reg.name.includes('Biratnagar');
          const isBht = reg.name.includes('Bharatpur');

          // Highlight badge if map is near coordinates
          const isActive = Math.abs(mapCenter.lat - reg.lat) < 0.15 && Math.abs(mapCenter.lng - reg.lng) < 0.15;

          return (
            <button
              key={reg.name}
              onClick={() => handleFlyToRegion(reg)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold shadow-md whitespace-nowrap transition-all border shrink-0 cursor-pointer ${
                isActive 
                  ? 'bg-charcoal text-backdrop border-charcoal scale-105' 
                  : 'bg-white/95 backdrop-blur-md text-charcoal hover:bg-stone-light border-stone'
              }`}
            >
              <span>
                {isKtm ? '🏛️' : isPkr ? '🏞️' : isBtl ? '☸️' : isBrt ? '🏭' : isBht ? '🦌' : '🇳🇵'}
              </span>
              <span>{language === 'NE' ? reg.nameNe : reg.name}</span>
            </button>
          );
        })}
      </div>

      {/* Map Control HUD (Floating Sidebar Box) */}
      <div className="absolute top-18 right-4 z-[999] flex flex-col gap-2 pointer-events-auto">
        {/* Heatmap Toggle */}
        <button
          onClick={() => setShowHeatmap(!showHeatmap)}
          className={`p-2.5 rounded-2xl shadow-lg border transition-all cursor-pointer flex items-center justify-center ${
            showHeatmap 
              ? 'bg-orange-500 hover:bg-orange-600 text-white border-orange-600 ring-2 ring-orange-400/50' 
              : 'bg-white/90 backdrop-blur text-charcoal-dark hover:bg-stone-light border-stone'
          }`}
          title={language === 'NE' ? "हिटम्याप तह अन/अफ गर्नुहोस्" : "Toggle Heatmap Layer"}
        >
          <Flame className={`w-5 h-5 ${showHeatmap ? 'animate-pulse' : ''}`} />
        </button>

        {/* Pin Markers Toggle */}
        <button
          onClick={() => setShowMarkers(!showMarkers)}
          className={`p-2.5 rounded-2xl shadow-lg border transition-all cursor-pointer flex items-center justify-center ${
            showMarkers 
              ? 'bg-charcoal hover:bg-charcoal-dark text-backdrop border-stone-dark' 
              : 'bg-white/90 backdrop-blur text-charcoal/60 hover:bg-stone-light border-stone'
          }`}
          title={language === 'NE' ? "मार्कर पिन अन/अफ गर्नुहोस्" : "Toggle Pin Markers"}
        >
          <Layers className="w-5 h-5" />
        </button>

        {/* Budget Allocation Advisor Indicator */}
        <button
          onClick={() => setShowBudgetAdvisor(!showBudgetAdvisor)}
          className={`p-2.5 rounded-2xl shadow-lg border transition-all cursor-pointer flex items-center justify-center ${
            showBudgetAdvisor 
              ? 'bg-[#10B981] hover:bg-[#059669] text-white border-emerald-600' 
              : 'bg-white/90 backdrop-blur text-charcoal-dark hover:bg-stone-light border-stone'
          }`}
          title={language === 'NE' ? "नगर बजेट सल्लाहकार खोल्नुहोस्" : "Open Budget Allocation Advisor"}
        >
          <Coins className="w-5 h-5" />
        </button>
      </div>

      {/* Floating Map Legend (Bottom Left corner) */}
      <div className="absolute bottom-4 left-4 z-[999] bg-white/95 backdrop-blur-md border border-stone p-3 rounded-2xl shadow-xl max-w-[210px] hidden sm:block pointer-events-auto">
        <h5 className="text-[10px] font-extrabold uppercase tracking-widest text-charcoal mb-2 flex items-center gap-1">
          <Info className="w-3.5 h-3.5 text-primary" />
          <span>{language === 'NE' ? "नक्सा संकेत सूची" : "Map Legend & Guide"}</span>
        </h5>
        
        <div className="space-y-1.5 text-[11px]">
          {showHeatmap && (
            <div className="space-y-1 pb-1.5 border-b border-stone/40">
              <span className="text-[9px] font-bold text-muted block uppercase">🔥 Infrastructure Heat</span>
              <div className="w-full h-2 rounded-full bg-gradient-to-r from-yellow-300 via-orange-400 to-red-600"></div>
              <div className="flex justify-between text-[9px] text-muted-dark">
                <span>Low</span>
                <span>Moderate</span>
                <span>Critical Zone</span>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <span className="text-[9px] font-bold text-muted block uppercase">{language === 'NE' ? "मुद्दा स्थितिहरू" : "Issue Statuses"}</span>
            <div className="grid grid-cols-2 gap-1 text-[9px] font-bold text-charcoal-dark">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#EF4444]"></span>
                <span>Under Review</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#3B82F6]"></span>
                <span>In Progress</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
                <span>Resolved</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#F59E0B]"></span>
                <span>Submitted</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BUDGET ALLOCATION ADVISOR OVERLAY SIDE-SHEET */}
      {showBudgetAdvisor && (
        <div className="absolute inset-y-0 right-0 w-full sm:w-[350px] bg-charcoal text-backdrop shadow-2xl z-[1001] flex flex-col border-l border-stone/10 p-5 overflow-y-auto animate-slide-left pointer-events-auto font-sans">
          <div className="flex justify-between items-center pb-4 border-b border-stone/20 mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-[#10B981]/20 rounded-xl text-[#10B981]">
                <Coins className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <h4 className="font-display font-black text-sm text-white tracking-tight">
                  {language === 'NE' ? "नगर बजेट सल्लाहकार" : "Municipal Budget Advisor"}
                </h4>
                <p className="text-[10px] text-stone-dark tracking-wide font-medium">
                  {language === 'NE' ? "मुद्दा भोल्युम र मतभारमा आधारित विश्लेषण" : "Issue Volume & Upvote Weight Analysis"}
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowBudgetAdvisor(false)}
              className="p-1.5 hover:bg-white/10 rounded-lg text-stone hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Context Summary */}
          <div className="bg-stone-dark/30 p-3.5 rounded-2xl border border-stone/25 space-y-2 mb-4">
            <p className="text-xs text-stone-light leading-relaxed">
              💡 <strong>{language === 'NE' ? "बजेट विनियोजन सिफारिस:" : "SLA & Budget Recommendation:"}</strong> {language === 'NE' ? "नागरिकहरूले उठाएका मुद्दाहरू र तिनको लोकप्रिय समर्थन (अपभोट्स) को आधारमा स्वचालित रूपमा बजेट प्राथमिकता तोकिएको छ।" : "Priorities are generated using a spatial upvote weight system to optimize infrastructure capital allocation across Nepal's municipalities."}
            </p>
          </div>

          <h5 className="text-[10px] font-extrabold uppercase tracking-widest text-stone mb-3 flex items-center gap-1">
            <TrendingUp className="w-4 h-4 text-orange-400" />
            <span>{language === 'NE' ? "हटस्पट बजेट प्राथमिकीकरण" : "HOTSPOT BUDGET PRIORITY LIST"}</span>
          </h5>

          {/* Dynamic Hotspot budget recommendations list */}
          <div className="space-y-3 flex-1">
            {calculatedHotspots.length === 0 ? (
              <div className="text-center py-6 text-xs text-stone">
                🚫 {language === 'NE' ? "कुनै डेटा उपलब्ध छैन" : "No active issues to analyze"}
              </div>
            ) : (
              calculatedHotspots.map((spot, index) => {
                const totalVotes = spot.totalVotes;
                const isCritical = spot.priority === 'CRITICAL';
                const isHigh = spot.priority === 'HIGH';

                return (
                  <div key={spot.name} className="p-3.5 bg-stone-dark/15 border border-stone/10 rounded-2xl space-y-2 hover:bg-stone-dark/25 transition">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-white">{index + 1}. {spot.name}</span>
                          {isCritical && <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>}
                        </div>
                        <span className="text-[10px] text-stone-light block">
                          📝 {spot.issueCount} {language === 'NE' ? 'मुद्दाहरू' : 'issues'} ({spot.criticalCount} active)
                        </span>
                      </div>
                      
                      <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded ${spot.colorClass}`}>
                        {language === 'NE' ? spot.priorityNe : spot.priority}
                      </span>
                    </div>

                    {/* Progress Bar of Support/Upvote Weight */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-stone">🗳️ Weight Score: {totalVotes} upvotes</span>
                        <span className="text-white font-bold">{spot.sharePercentage}% budget priority</span>
                      </div>
                      <div className="w-full h-2 bg-stone-dark/50 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-1000 ${
                            isCritical ? 'bg-gradient-to-r from-red-500 to-orange-500' : isHigh ? 'bg-orange-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${spot.sharePercentage}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Suggested Action Item */}
                    <div className="flex items-center gap-1 text-[10px] text-stone-light/90 italic pt-1 border-t border-stone/10 mt-1">
                      {isCritical ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                          <span>Immediate dispatch recommended. Allocate major funds.</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                          <span>Standard budget allocation. Monitor status.</span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-4 border-t border-stone/10 mt-4 text-[10px] text-stone text-center">
            {language === 'NE' ? "पालिका विकास बजेट रणनीतिक विनियोजन प्रणाली" : "Nepal Municipal Infrastructure Budget Advisor"}
          </div>
        </div>
      )}

      {/* Main Leaflet Map Container */}
      <MapContainer
        center={[mapCenter.lat, mapCenter.lng]}
        zoom={zoomLevel}
        className="w-full h-full"
        zoomControl={true}
        key={`${mapCenter.lat}-${mapCenter.lng}-${zoomLevel}`} // Trigger container rebuild on camera hop
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Dynamic heatmap Canvas Overlay */}
        <HeatmapLayer issues={issues} visible={showHeatmap} />

        <UpdateMapCenter center={mapCenter} zoom={zoomLevel} />

        <MapClickHandler
          isPickingLocation={isPickingLocation}
          onLocationPicked={onLocationPicked}
        />

        {/* Dynamic picked location marker for the reporting form */}
        {isPickingLocation && pickedLocation && (
          <Marker
            position={[pickedLocation.lat, pickedLocation.lng]}
            icon={L.divIcon({
              html: `
                <div class="relative flex items-center justify-center scale-110">
                  <div class="absolute w-8 h-8 rounded-full animate-ping pointer-events-none opacity-50 bg-[#F27D26]"></div>
                  <div class="flex items-center justify-center w-7 h-7 rounded-full bg-[#F27D26] border-2 border-white shadow-lg text-sm select-none z-10">
                    🎯
                  </div>
                  <div class="absolute -bottom-1 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-[#F27D26] z-0"></div>
                </div>
              `,
              className: 'custom-leaflet-pin',
              iconSize: [32, 32],
              iconAnchor: [16, 32]
            })}
          />
        )}

        {/* Main issues pins */}
        {showMarkers && issues.map((issue) => {
          const isSelected = selectedIssue?.id === issue.id;
          return (
            <Marker
              key={issue.id}
              position={[issue.latitude, issue.longitude]}
              icon={createCustomIcon(issue.status, issue.category, isSelected)}
              eventHandlers={{
                click: () => {
                  onSelectIssue(issue);
                },
              }}
            >
              <Popup>
                <div id={`popup-${issue.id}`} className="p-1.5 max-w-[260px] font-sans">
                  {issue.imageUrl && (
                    <img
                      src={issue.imageUrl}
                      alt={issue.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-24 object-cover rounded-lg mb-2 shadow-sm border border-stone/40"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: `${getStatusColor(issue.status)}20`,
                        color: getStatusColor(issue.status),
                      }}
                    >
                      {issue.category} • {issue.status}
                    </span>
                    <span className="text-muted text-[10px] font-medium flex items-center gap-0.5">
                      👍 {issue.upvotes} {language === 'NE' ? "अपभोट" : "upvotes"}
                    </span>
                  </div>
                  <h4 className="font-display font-semibold text-charcoal-dark text-xs leading-tight mb-1">{issue.title}</h4>
                  <p className="text-charcoal text-[11px] line-clamp-2 mb-2 leading-normal">{issue.description}</p>
                  <p className="text-muted text-[10px] italic mb-2">📍 {language === 'NE' ? "वडा" : "Ward"} {issue.wardNumber}, {issue.landmarkText}</p>

                  {isAdminMode && onUpdateStatus && (
                    <div className="pt-2 border-t border-stone-light mt-2">
                      <p className="text-muted text-[10px] font-bold uppercase mb-1">Update Status (Admin)</p>
                      <div className="grid grid-cols-2 gap-1">
                        {(['Submitted', 'Under Review', 'In Progress', 'Resolved'] as CivicIssue['status'][]).map((statusVal) => (
                          <button
                            key={statusVal}
                            onClick={() => onUpdateStatus(issue.id, statusVal)}
                            disabled={issue.status === statusVal}
                            className={`text-[9px] font-bold py-1 px-1.5 rounded text-center transition-all cursor-pointer ${
                              issue.status === statusVal
                                ? 'bg-stone text-charcoal/80 cursor-default'
                                : 'bg-sage hover:bg-stone-light text-primary active:scale-95'
                            }`}
                          >
                            {statusVal}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
