import React, { useState, useMemo, useEffect } from 'react';
import { CivicIssue, IssueCategory, IssueStatus, Authority } from '../types';
import MapScreen, { getStatusColor } from './MapScreen';
import { 
  FileSpreadsheet, Hourglass, CheckCircle, AlertTriangle, RefreshCw, 
  Calendar, MapPin, Tag, UserCheck, MessageSquare, Map, Grid, Search, 
  ArrowUpDown, Send, SlidersHorizontal, ArrowUp, UserPlus, Key, Shield, User, Mail
} from 'lucide-react';
import { Language, TRANSLATIONS } from '../utils/translations';

interface AdminDashboardProps {
  issues: CivicIssue[];
  currentAuthority?: Authority | null;
  onUpdateStatus: (issueId: string, newStatus: IssueStatus) => void;
  onUpdateTeam?: (issueId: string, assignedTeam: string) => void;
  onUpdateOfficialResponse?: (issueId: string, officialResponse: string) => void;
  onDeleteIssue?: (issueId: string) => void;
  onRegisterAuthority?: (name: string, email: string, pass: string, dept: IssueCategory | 'All', ward: number) => Promise<void>;
  language?: Language;
}

type DepartmentFilter = 'All' | 'Electricity' | 'Water' | 'Road' | 'Drainage' | 'Other';
type SortField = 'upvotes' | 'createdAt' | 'wardNumber';

export default function AdminDashboard({
  issues,
  currentAuthority,
  onUpdateStatus,
  onUpdateTeam,
  onUpdateOfficialResponse,
  onDeleteIssue,
  onRegisterAuthority,
  language = 'EN',
}: AdminDashboardProps) {
  const t = TRANSLATIONS[language];

  // Tab State: queue (default) vs register (only for role: admin)
  const [activeTab, setActiveTab] = useState<'queue' | 'register'>('queue');
  // Mobile Tab State for Admin Dashboard (Queue vs Map)
  const [adminMobileTab, setAdminMobileTab] = useState<'queue' | 'map'>('queue');

  // Sidebar Department switcher state
  const [activeDepartment, setActiveDepartment] = useState<DepartmentFilter>(() => {
    if (currentAuthority && currentAuthority.department !== 'All') {
      return currentAuthority.department;
    }
    return 'All';
  });
  
  // Top bar Ward switcher state (0 means All Wards)
  const [activeWard, setActiveWard] = useState<number>(() => {
    if (currentAuthority && currentAuthority.ward !== 0) {
      return currentAuthority.ward;
    }
    return 0;
  });

  // Sync state if currentAuthority changes
  useEffect(() => {
    if (currentAuthority) {
      if (currentAuthority.department !== 'All') {
        setActiveDepartment(currentAuthority.department);
      }
      if (currentAuthority.ward !== 0) {
        setActiveWard(currentAuthority.ward);
      }
    }
  }, [currentAuthority]);

  // Form states for creating a new concerned authority account
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newDept, setNewDept] = useState<IssueCategory | 'All'>('All');
  const [newWard, setNewWard] = useState<number>(0);
  const [regLoading, setRegLoading] = useState(false);
  const [regSuccess, setRegSuccess] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || !newPassword.trim()) {
      setRegError(language === 'NE' ? 'कृपया सबै विवरणहरू भर्नुहोस्।' : 'Please fill out all fields.');
      return;
    }
    if (newPassword.length < 6) {
      setRegError(language === 'NE' ? 'पासवर्ड कम्तिमा ६ अक्षरको हुनुपर्छ।' : 'Password must be at least 6 characters.');
      return;
    }

    setRegLoading(true);
    setRegError(null);
    setRegSuccess(false);

    try {
      if (onRegisterAuthority) {
        await onRegisterAuthority(newName, newEmail, newPassword, newDept, newWard);
        setRegSuccess(true);
        setNewName('');
        setNewEmail('');
        setNewPassword('');
        setNewDept('All');
        setNewWard(0);
      } else {
        throw new Error("Registration function is not linked.");
      }
    } catch (err: any) {
      console.error(err);
      setRegError(err.message || 'Registration failed.');
    } finally {
      setRegLoading(false);
    }
  };

  // Sorting state
  const [sortBy, setSortBy] = useState<SortField>('upvotes');

  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Selected focused issue for split-workspace & map panning
  const [focusedIssue, setFocusedIssue] = useState<CivicIssue | null>(null);

  // Temporary response feedback values
  const [draftResponses, setDraftResponses] = useState<Record<string, string>>({});

  // 1. Filtered issues according to Department (category) and Ward
  const filteredIssues = useMemo(() => {
    return issues.filter(issue => {
      const matchesDept = activeDepartment === 'All' || issue.category === activeDepartment;
      const matchesWard = activeWard === 0 || issue.wardNumber === activeWard;
      return matchesDept && matchesWard;
    });
  }, [issues, activeDepartment, activeWard]);

  // 2. Sorted issues according to sorting choices
  const sortedAndFilteredIssues = useMemo(() => {
    const list = [...filteredIssues];
    list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'upvotes') {
        comparison = (a.upvotes || 0) - (b.upvotes || 0);
      } else if (sortBy === 'createdAt') {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortBy === 'wardNumber') {
        comparison = a.wardNumber - b.wardNumber;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });
    return list;
  }, [filteredIssues, sortBy, sortOrder]);

  // Compute metric cards on the full/filtered set
  const metrics = useMemo(() => {
    const subset = activeWard === 0 ? issues : issues.filter(i => i.wardNumber === activeWard);
    return {
      total: subset.length,
      actionRequired: subset.filter(i => i.status === 'Submitted' || i.status === 'Under Review').length,
      inProgress: subset.filter(i => i.status === 'In Progress').length,
      resolved: subset.filter(i => i.status === 'Resolved').length,
    };
  }, [issues, activeWard]);

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Just now';
    }
  };

  // Toggle sort field or change order
  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  // List of simulated field squads per category to choose from
  const getSimulatedTeams = (category: IssueCategory) => {
    switch (category) {
      case 'Electricity':
        return [
          "NEA Butwal Central Grid Crew A",
          "NEA Ward 4 Emergency Linemen",
          "Butwal NEA Substation Unit B",
          "Nepal Electricity Authority Squad Delta"
        ];
      case 'Water':
        return [
          "Butwal Khanepani Board Team A",
          "Municipal Water Pipeline Valve Squad",
          "Devinagar Khanepani Maintenance Unit",
          "Water Supply leakage specialist"
        ];
      case 'Road':
        return [
          "Ward Maintenance Civil Engineers",
          "Butwal City Highway Asphalt repair Squad B",
          "Municipal Public Works Concrete Unit",
          "Lumbini Regional Road Division"
        ];
      case 'Drainage':
        return [
          "Ward 4 Drainage and Sewage Cleaners",
          "Monsoon Emergency Canal Unclogging Crew",
          "Sanitation Division Team E",
          "Butwal Municipality Drainage Taskforce"
        ];
      default:
        return [
          "Ward Emergency Dispatch squad",
          "Municipal Rapid Response Unit Alpha",
          "Community Police Volunteer Support",
          "General Ward Utility Engineers"
        ];
    }
  };

  const handleStatusChange = (id: string, nextStatus: IssueStatus) => {
    onUpdateStatus(id, nextStatus);
    // Sync focused issue state if selected
    if (focusedIssue?.id === id) {
      setFocusedIssue(prev => prev ? { ...prev, status: nextStatus } : null);
    }
  };

  const handleTeamChange = (id: string, team: string) => {
    if (onUpdateTeam) {
      onUpdateTeam(id, team);
      if (focusedIssue?.id === id) {
        setFocusedIssue(prev => prev ? { ...prev, assignedTeam: team } : null);
      }
    }
  };

  const handleResponseSubmit = (id: string) => {
    const text = draftResponses[id]?.trim();
    if (!text) return;
    if (onUpdateOfficialResponse) {
      onUpdateOfficialResponse(id, text);
      if (focusedIssue?.id === id) {
        setFocusedIssue(prev => prev ? { ...prev, officialResponse: text } : null);
      }
      setDraftResponses(prev => ({ ...prev, [id]: '' }));
    }
  };

  return (
    <div className="space-y-6 w-full text-left">
      {/* Tab bar for Super Admins */}
      {currentAuthority?.role === 'admin' && (
        <div className="flex border-b border-stone/60 pb-0.5 max-w-full overflow-x-auto shrink-0 gap-2 mb-4">
          <button
            onClick={() => setActiveTab('queue')}
            className={`px-5 py-3 border-b-2 font-display text-xs sm:text-sm font-bold flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'queue'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted hover:text-charcoal'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{language === 'NE' ? 'सक्रिय घटना सूची' : 'Active Incidents Queue'}</span>
          </button>
          <button
            onClick={() => setActiveTab('register')}
            className={`px-5 py-3 border-b-2 font-display text-xs sm:text-sm font-bold flex items-center gap-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'register'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted hover:text-charcoal'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>{language === 'NE' ? 'सरोकारवाला अधिकारी दर्ता' : 'Register Concerned Authority'}</span>
          </button>
        </div>
      )}

      {activeTab === 'register' ? (
        <div className="max-w-xl mx-auto bg-white border border-stone rounded-3xl p-6 md:p-8 shadow-sm space-y-6 animate-fade-in text-left my-6">
          <div className="flex items-center gap-3 pb-4 border-b border-stone-light">
            <div className="p-3 bg-sage/50 text-primary rounded-2xl">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-charcoal-dark leading-tight">
                {language === 'NE' ? 'नयाँ सरोकारवाला अधिकारी दर्ता गर्नुहोस्' : 'Create Concerned Authority Account'}
              </h3>
              <p className="text-muted text-[11px] mt-0.5">
                {language === 'NE' ? 'वडा कार्यालय र विभाग अनुसार जिम्मेवारी तोकेर नयाँ एकाउन्ट सिर्जना गर्नुहोस्।' : 'Register accounts for specific utility departments or Ward offices.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            {regError && (
              <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-600 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{regError}</span>
              </div>
            )}
            
            {regSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-600 text-xs font-semibold rounded-xl flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{language === 'NE' ? 'नयाँ एकाउन्ट सफलतापूर्वक सिर्जना भयो!' : 'Authority account successfully created and saved to Firestore!'}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-charcoal-dark block">
                {language === 'NE' ? 'अधिकारी / विभागको नाम' : 'Authority / Officer Name'}
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 w-4 h-4 text-muted" />
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={language === 'NE' ? 'उदा. विद्युत प्राधिकरण प्रमुख' : 'e.g. NEA Utility Officer'}
                  className="w-full bg-stone-light/50 border border-stone px-10 py-2.5 rounded-xl text-xs text-charcoal outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-charcoal-dark block">
                {language === 'NE' ? 'इमेल ठेगाना' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-muted" />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="e.g. electricity@butwal.gov.np"
                  className="w-full bg-stone-light/50 border border-stone px-10 py-2.5 rounded-xl text-xs text-charcoal outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-charcoal-dark block">
                {language === 'NE' ? 'लगइन पासवर्ड' : 'Login Password'}
              </label>
              <div className="relative">
                <Key className="absolute left-3.5 top-3 w-4 h-4 text-muted" />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-stone-light/50 border border-stone px-10 py-2.5 rounded-xl text-xs text-charcoal outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-dark block">
                  {language === 'NE' ? 'विभाग / विधा' : 'Department/Category'}
                </label>
                <select
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value as any)}
                  className="w-full bg-stone-light/50 border border-stone px-3.5 py-2.5 rounded-xl text-xs text-charcoal outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition cursor-pointer"
                >
                  <option value="All">{language === 'NE' ? 'सबै विभागहरू' : 'All Departments'}</option>
                  <option value="Electricity">Electricity</option>
                  <option value="Water">Water</option>
                  <option value="Road">Road</option>
                  <option value="Drainage">Drainage</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-dark block">
                  {language === 'NE' ? 'जिम्मेवार वडा कार्यालय' : 'Ward Assignment'}
                </label>
                <select
                  value={newWard}
                  onChange={(e) => setNewWard(Number(e.target.value))}
                  className="w-full bg-stone-light/50 border border-stone px-3.5 py-2.5 rounded-xl text-xs text-charcoal outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition cursor-pointer"
                >
                  <option value={0}>{language === 'NE' ? 'सबै वडाहरू (All)' : 'All Wards (0)'}</option>
                  {Array.from({ length: 19 }, (_, i) => i + 1).map((w) => (
                    <option key={w} value={w}>{language === 'NE' ? `वडा नम्बर ${w}` : `Ward Office ${w}`}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={regLoading}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-primary hover:bg-primary-dark disabled:bg-primary/50 text-white text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
              >
                {regLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>{language === 'NE' ? 'अधिकारी एकाउन्ट सिर्जना गर्नुहोस्' : 'Create Authority Account'}</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div id="admin-workspace-grid" className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          
          {/* Sidebar Controls (Left Rail - 2 columns) */}
          <div id="sidebar-controls" className="xl:col-span-2 space-y-4">
            {/* Department Switcher Card */}
            <div className="bg-white border border-stone rounded-2xl p-4 shadow-sm space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted block mb-2">{language === 'NE' ? 'सम्बन्धित मर्मत विभाग' : 'Department Dispatch'}</span>
              <div className="flex flex-row xl:flex-col gap-1.5 overflow-x-auto xl:overflow-visible pb-2 xl:pb-0">
                {(['All', 'Electricity', 'Water', 'Road', 'Drainage', 'Other'] as DepartmentFilter[]).filter((dept) => {
                  if (currentAuthority && currentAuthority.department !== 'All') {
                    return dept === currentAuthority.department;
                  }
                  return true;
                }).map((dept) => {
                  const isActive = activeDepartment === dept;
                  let label: string = dept;
                  let emoji = '🌐';
                  if (dept === 'All') { label = language === 'NE' ? 'सर्कल सबै' : 'Overview (All)'; emoji = '🌐'; }
                  if (dept === 'Electricity') { label = language === 'NE' ? 'विद्युत (NEA)' : 'NEA Electricity'; emoji = '⚡'; }
                  if (dept === 'Water') { label = language === 'NE' ? 'खानेपानी बोर्ड' : 'Khanepani Board'; emoji = '💧'; }
                  if (dept === 'Road') { label = language === 'NE' ? 'सडक पूर्वाधार' : 'Road Department'; emoji = '🚧'; }
                  if (dept === 'Drainage') { label = language === 'NE' ? 'ढल / फोहोर' : 'Waste & Drainage'; emoji = '🌊'; }
                  if (dept === 'Other') { label = language === 'NE' ? 'अन्य शाखा' : 'Other Utility'; emoji = '⚙️'; }

                  return (
                    <button
                      key={dept}
                      onClick={() => {
                        setActiveDepartment(dept);
                        setFocusedIssue(null);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer ${
                        isActive 
                          ? 'bg-primary text-white shadow-md' 
                          : 'bg-stone-light/50 hover:bg-stone-light text-charcoal'
                      }`}
                    >
                      <span className="text-base leading-none">{emoji}</span>
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

        {/* Info card for Codefest */}
        <div className="bg-charcoal text-stone-light rounded-2xl p-4 shadow-inner space-y-2 text-left hidden xl:block">
          <span className="text-[9px] uppercase tracking-wider font-bold text-amber-400">Codefest 2026 Blueprint</span>
          <p className="text-[11px] leading-relaxed text-stone/90">
            This workspace demonstrates the <strong>Concerned Authority Dashboard</strong>. Real-time updates securely sync to the user view on submission or status changes.
          </p>
        </div>
      </div>

      {/* Main Workspace (10 columns) */}
      <div id="main-admin-content" className="xl:col-span-10 space-y-5">
        
        {/* Ward Filter Bar + Real-time Metrics Banner */}
        <div className="bg-white border border-stone rounded-2xl p-4.5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sage text-primary rounded-xl">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-muted uppercase block">{t.wardFilterLabel}</span>
              <div className="flex items-center gap-2 mt-1">
                <select
                  value={activeWard}
                  onChange={(e) => {
                    setActiveWard(Number(e.target.value));
                    setFocusedIssue(null);
                  }}
                  className="bg-stone-light border border-stone focus:border-primary px-3 py-1.5 rounded-xl text-xs font-bold text-charcoal outline-none transition cursor-pointer"
                >
                  <option value={0}>{t.allWards}</option>
                  {Array.from({ length: 19 }, (_, i) => i + 1).map((w) => (
                    <option key={w} value={w}>{language === 'NE' ? `वडा नम्बर ${w} कार्यालय` : `Ward Office ${w} View`}</option>
                  ))}
                </select>
                <span className="text-muted text-xs font-semibold">
                  ({filteredIssues.length} {language === 'NE' ? 'वडा रिपोर्ट' : 'Ward Reports'})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-stone-light/50 border border-stone/50 px-3 py-1.5 rounded-xl text-[11px] font-bold text-charcoal">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{language === 'NE' ? 'लाइभ सिङ्क्रोनाइजेसन सक्रिय' : 'LIVE FIRESTORE DEPT BROADCAST ACTIVE'}</span>
          </div>
        </div>

        {/* Dynamic Analytics Metric Row */}
        <div id="admin-metrics-grid" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Metric 1 */}
          <div className="bg-white border border-stone p-4.5 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-muted text-[10px] font-bold uppercase tracking-wider block">{t.totalReports}</span>
              <span className="font-display text-2xl font-bold text-charcoal-dark font-mono">{metrics.total}</span>
            </div>
            <div className="p-3 bg-sage/50 text-primary rounded-xl shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </div>

          {/* Metric 2 */}
          <div className="bg-white border border-stone p-4.5 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-muted text-[10px] font-bold uppercase tracking-wider block">{t.pendingReview}</span>
              <span className="font-display text-2xl font-bold text-terracotta font-mono">{metrics.actionRequired}</span>
            </div>
            <div className="p-3 bg-orange-50 text-terracotta rounded-xl shrink-0">
              <Hourglass className="w-5 h-5 animate-spin" style={{ animationDuration: '4s' }} />
            </div>
          </div>

          {/* Metric 3 */}
          <div className="bg-white border border-stone p-4.5 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-muted text-[10px] font-bold uppercase tracking-wider block">{t.inProgressLabel}</span>
              <span className="font-display text-2xl font-bold text-blue-600 font-mono">{metrics.inProgress}</span>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0">
              <AlertTriangle className="w-5 h-5 text-blue-500" />
            </div>
          </div>

          {/* Metric 4 */}
          <div className="bg-white border border-stone p-4.5 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-muted text-[10px] font-bold uppercase tracking-wider block">{t.resolvedLabel}</span>
              <span className="font-display text-2xl font-bold text-emerald-600 font-mono">{metrics.resolved}</span>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Mobile Split Switcher for Admin Dashboard */}
        <div className="lg:hidden flex bg-white p-1 rounded-2xl border border-stone shadow-sm w-full shrink-0 mb-3">
          <button
            onClick={() => setAdminMobileTab('queue')}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
              adminMobileTab === 'queue'
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted'
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>{language === 'NE' ? 'घटना सूची' : 'Queue List'} ({filteredIssues.length})</span>
          </button>
          <button
            onClick={() => setAdminMobileTab('map')}
            className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
              adminMobileTab === 'map'
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted'
            }`}
          >
            <Map className="w-4 h-4" />
            <span>{language === 'NE' ? 'सक्रिय नक्सा' : 'Cluster Map'}</span>
          </button>
        </div>

        {/* Dual-View Operations Panel (Split Workspace) */}
        <div id="split-operations-panel" className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[650px] min-h-[500px]">
          
          {/* Left Half: Task Queue Feed & Action Box (7 columns / 58% width) */}
          <div className={`lg:col-span-7 bg-white border border-stone rounded-3xl overflow-hidden flex flex-col h-full shadow-sm ${
            adminMobileTab === 'queue' ? 'flex' : 'hidden lg:flex'
          }`}>
            {/* Table Header controls */}
            <div className="p-4 border-b border-stone bg-backdrop/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="font-display font-bold text-charcoal-dark text-sm leading-tight">
                  {language === 'NE' ? 'समाधान नभएका कार्य सूची' : 'Real-time Maintenance Queue'}
                </h3>
                <p className="text-muted text-[11px]">{language === 'NE' ? 'समर्थन (Upvotes) वा मिति अनुसार क्रमबद्ध गरेर टोली परिचालन गर्नुहोस्।' : 'Manage field dispatches and responses for active citizen tickets.'}</p>
              </div>

              {/* Sorting Buttons */}
              <div className="flex items-center gap-1 bg-stone-light/50 p-1 rounded-xl border border-stone/30">
                <button
                  onClick={() => handleSort('upvotes')}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition ${
                    sortBy === 'upvotes' ? 'bg-white text-primary shadow-sm' : 'text-muted hover:text-primary'
                  }`}
                  title="Sort by Consensus Upvotes"
                >
                  <ArrowUp className="w-3 h-3" />
                  <span>Upvotes</span>
                </button>
                <button
                  onClick={() => handleSort('createdAt')}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition ${
                    sortBy === 'createdAt' ? 'bg-white text-primary shadow-sm' : 'text-muted hover:text-primary'
                  }`}
                  title="Sort by Date Created"
                >
                  <Calendar className="w-3 h-3" />
                  <span>Date</span>
                </button>
                <button
                  onClick={() => handleSort('wardNumber')}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition ${
                    sortBy === 'wardNumber' ? 'bg-white text-primary shadow-sm' : 'text-muted hover:text-primary'
                  }`}
                  title="Sort by Ward Office"
                >
                  <MapPin className="w-3 h-3" />
                  <span>Ward</span>
                </button>
              </div>
            </div>

            {/* Task list container */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-backdrop/10 min-h-0">
              {sortedAndFilteredIssues.length === 0 ? (
                <div className="py-24 text-center flex flex-col items-center justify-center gap-2">
                  <span className="text-3xl">📭</span>
                  <h4 className="font-display font-semibold text-charcoal text-sm mt-2">{language === 'NE' ? 'यस विधामा कुनै रिपोर्ट उपलब्ध छैन' : 'No Active Tickets'}</h4>
                  <p className="text-muted text-xs max-w-xs mx-auto">There are no reports matches the filtered Ward or Department. Toggle selectors to view other tickets.</p>
                </div>
              ) : (
                sortedAndFilteredIssues.map((issue) => {
                  const isFocused = focusedIssue?.id === issue.id;
                  const formattedTime = formatDate(issue.createdAt);
                  const teamsList = getSimulatedTeams(issue.category);

                  return (
                    <div
                      key={issue.id}
                      onClick={() => setFocusedIssue(issue)}
                      className={`p-4 rounded-2xl border transition-all duration-150 cursor-pointer text-left relative flex flex-col gap-3 ${
                        isFocused 
                          ? 'border-primary ring-2 ring-primary/20 bg-sage/20 shadow-md' 
                          : 'border-stone/45 bg-white hover:border-stone hover:bg-stone-light/20 shadow-sm'
                      }`}
                    >
                      {/* Priority Tag (Upvotes Indicator) */}
                      {issue.upvotes >= 10 && (
                        <div className="absolute top-3 right-3 bg-rose-50 text-rose-600 border border-rose-100 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md flex items-center gap-1">
                          <span className="w-1 h-1 bg-rose-600 rounded-full animate-ping"></span>
                          <span>{issue.upvotes} {language === 'NE' ? 'सहमति मत' : 'Upvotes (High Consensus)'}</span>
                        </div>
                      )}

                      <div className="flex gap-3">
                        {issue.imageUrl && (
                          <img
                            src={issue.imageUrl}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 object-cover rounded-xl border border-stone/50 shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span 
                              className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md"
                              style={{
                                backgroundColor: `${getStatusColor(issue.status)}15`,
                                color: getStatusColor(issue.status),
                              }}
                            >
                              {issue.category} • {issue.status}
                            </span>
                            <span className="text-muted text-[9px] font-mono">
                              {issue.trackingToken || `ID: ${issue.id.slice(0, 8)}`}
                            </span>
                          </div>
                          <h4 className="font-display font-semibold text-charcoal-dark text-xs sm:text-sm truncate leading-snug">
                            {issue.title}
                          </h4>
                          <p className="text-muted text-[11px] line-clamp-1">
                            {issue.description}
                          </p>
                        </div>
                      </div>

                      {/* Address & Timestamp Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted font-semibold pt-2 border-t border-stone-light">
                        <span className="flex items-center gap-1 truncate max-w-[150px] sm:max-w-xs">
                          <MapPin className="w-3 h-3" />
                          <span>Ward {issue.wardNumber} Office, {issue.landmarkText}</span>
                        </span>
                        <span className="flex items-center gap-1 shrink-0">
                          <Calendar className="w-3 h-3" />
                          <span>{formattedTime}</span>
                        </span>
                      </div>

                      {/* Expanded Active Panel Controls if selected */}
                      {isFocused && (
                        <div className="mt-2 pt-3.5 border-t border-primary/20 space-y-4 bg-primary/5 p-3 rounded-xl border border-primary/10 animate-fade-in" onClick={e => e.stopPropagation()}>
                          
                          {/* 1. Status Dropdown & Team Dispatch Row */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[9px] font-bold text-muted uppercase block">{t.updateStatusLabel}</label>
                              <select
                                value={issue.status}
                                onChange={(e) => handleStatusChange(issue.id, e.target.value as IssueStatus)}
                                className="w-full bg-white border border-stone px-3 py-2 rounded-xl text-xs font-bold text-charcoal outline-none cursor-pointer focus:ring-2 focus:ring-primary/10"
                              >
                                <option value="Submitted">🆕 Submitted (Under Queue)</option>
                                <option value="Under Review">🔍 Under Official Review</option>
                                <option value="In Progress">⚙️ Dispatched & In Progress</option>
                                <option value="Resolved">✅ Resolved (SLA Completed)</option>
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[9px] font-bold text-muted uppercase block">{t.assignTeamLabel}</label>
                              <select
                                value={issue.assignedTeam || ''}
                                onChange={(e) => handleTeamChange(issue.id, e.target.value)}
                                className="w-full bg-white border border-stone px-3 py-2 rounded-xl text-xs font-bold text-charcoal outline-none cursor-pointer focus:ring-2 focus:ring-primary/10"
                              >
                                <option value="">{t.teamUnassigned}</option>
                                {teamsList.map(team => (
                                  <option key={team} value={team}>{team}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* 2. Official Comment Response Input */}
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-bold text-muted uppercase block">{t.officialResponse}</label>
                            {issue.officialResponse ? (
                              <div className="bg-white border border-stone/60 p-2.5 rounded-xl text-xs text-charcoal font-semibold shadow-inner leading-relaxed flex items-start gap-2">
                                <MessageSquare className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                                <div className="flex-1">
                                  <span>{issue.officialResponse}</span>
                                  <span className="block text-[9px] text-muted font-normal mt-1">{language === 'NE' ? 'सार्वजनिक नागरिक प्रतिक्रियामा सिङ्क्रोनाइज्ड' : 'Broadcasted Live to Citizen Portal'}</span>
                                </div>
                              </div>
                            ) : (
                              <p className="text-muted text-[10px] italic">{t.noResponseYet}</p>
                            )}
                            
                            <div className="flex items-center gap-2 mt-2">
                              <input
                                type="text"
                                value={draftResponses[issue.id] || ''}
                                onChange={(e) => setDraftResponses(prev => ({ ...prev, [issue.id]: e.target.value }))}
                                placeholder={t.addCommentPlaceholder}
                                className="flex-1 bg-white border border-stone px-3 py-2 rounded-xl text-xs text-charcoal outline-none focus:ring-2 focus:ring-primary/15 transition shadow-inner"
                              />
                              <button
                                type="button"
                                onClick={() => handleResponseSubmit(issue.id)}
                                className="p-2 bg-primary text-white rounded-xl hover:bg-primary-dark transition active:scale-95 cursor-pointer shrink-0"
                                title="Post response update"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Delete option for demo maintenance */}
                          {onDeleteIssue && (
                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm("Are you sure you want to permanently delete this report from the public civic pulse database?")) {
                                    onDeleteIssue(issue.id);
                                    setFocusedIssue(null);
                                  }
                                }}
                                className="text-[10px] font-bold text-rose-500 hover:text-rose-700 transition"
                              >
                                🗑️ Delete Report Permanently
                              </button>
                            </div>
                          )}

                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Half: Live interactive Ward map workspace (5 columns / 42% width) */}
          <div className={`lg:col-span-5 bg-white border border-stone rounded-3xl overflow-hidden flex flex-col h-full shadow-sm p-2 ${
            adminMobileTab === 'map' ? 'flex' : 'hidden lg:flex'
          }`}>
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-stone shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse"></span>
                <span className="text-xs font-bold text-charcoal">{language === 'NE' ? 'कार्यालय लाइभ घटना नक्सा' : 'Ward Incident Cluster Map'}</span>
              </div>
              {focusedIssue && (
                <button
                  onClick={() => setFocusedIssue(null)}
                  className="text-[10px] font-bold text-primary hover:text-primary-dark transition cursor-pointer"
                >
                  Clear focus
                </button>
              )}
            </div>
            
            {/* Embedded Live Map Screen */}
            <div className="flex-1 w-full relative">
              <MapScreen
                issues={filteredIssues}
                selectedIssue={focusedIssue}
                onSelectIssue={setFocusedIssue}
                isPickingLocation={false}
                pickedLocation={null}
                onLocationPicked={() => {}}
                isAdminMode={true}
                onUpdateStatus={handleStatusChange}
              />
            </div>

            {/* Quick Map Legend */}
            <div className="bg-backdrop/50 p-2.5 border-t border-stone flex flex-wrap justify-between items-center text-[10px] font-bold text-muted gap-2">
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: getStatusColor('Submitted') }}></span>
                <span>Submitted</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: getStatusColor('Under Review') }}></span>
                <span>Under Review</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: getStatusColor('In Progress') }}></span>
                <span>In Progress</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: getStatusColor('Resolved') }}></span>
                <span>Resolved</span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
      )}
    </div>
  );
}
