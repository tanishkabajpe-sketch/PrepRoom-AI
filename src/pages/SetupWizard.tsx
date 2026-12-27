import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  GraduationCap,
  Code2,
  Users,
  Compass,
  Sparkles,
  Zap,
  Check,
  Upload,
  FileText,
  Wand2,
  Plus,
  X,
  Clock,
  Loader2,
  Tag,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { api } from '../api/client';
import { ExperienceLevel, InterviewDuration } from '../types';

const STEP_META = [
  { num: 1, title: 'Interview Type', subtitle: 'Pick the round format, level & pace' },
  { num: 2, title: 'Domain & Role', subtitle: 'Set your target field & skills' },
  { num: 3, title: 'Company or Club', subtitle: 'Add context so prompts feel tailored' },
  { num: 4, title: 'Interview Task', subtitle: 'Upload or type a prompt (optional)' },
];

const EXPERIENCE_LEVELS: Array<{ id: ExperienceLevel; label: string; desc: string }> = [
  { id: 'fresher', label: 'Student / Beginner', desc: '1st–2nd year or first mock' },
  { id: 'internship', label: 'Internship Applicant', desc: 'Summer/winter role prep' },
  { id: 'placement', label: 'Final-Year Placement', desc: 'Campus hiring rounds' },
  { id: 'early_career', label: 'Early Career (0–2 yrs)', desc: 'Full-time lateral switch' },
];

function renderTypeIcon(name: string) {
  switch (name) {
    case 'code':
      return <Code2 className="h-5 w-5" />;
    case 'users':
      return <Users className="h-5 w-5" />;
    case 'compass':
      return <Compass className="h-5 w-5" />;
    case 'sparkles':
      return <Sparkles className="h-5 w-5" />;
    default:
      return <Zap className="h-5 w-5" />;
  }
}

function getAccentClasses(accent: string, selected: boolean) {
  const map: Record<string, { icon: string; badge: string }> = {
    indigo: { icon: 'bg-indigo-50 text-indigo-600', badge: 'bg-indigo-100 text-indigo-700' },
    teal: { icon: 'bg-teal-50 text-teal-600', badge: 'bg-teal-100 text-teal-700' },
    violet: { icon: 'bg-violet-50 text-violet-600', badge: 'bg-violet-100 text-violet-700' },
    amber: { icon: 'bg-amber-50 text-amber-600', badge: 'bg-amber-100 text-amber-700' },
    rose: { icon: 'bg-rose-50 text-rose-600', badge: 'bg-rose-100 text-rose-700' },
  };
  const found = map[accent] ?? map.indigo;
  return {
    card: selected
      ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/15 shadow-sm'
      : 'border-slate-200 bg-white hover:border-indigo-300',
    icon: found.icon,
    badge: found.badge,
  };
}

export const SetupWizard: React.FC = () => {
  const {
    catalog,
    catalogLoading,
    draftConfig,
    updateDraftConfig,
    setupStep,
    setSetupStep,
    launchSessionFromSetup,
    navigate,
    showToast,
  } = useSession();

  const [customValue, setCustomValue] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [launching, setLaunching] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (catalogLoading || !catalog) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-24 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="mt-3 text-sm font-medium text-slate-600">Loading sample interview catalog from Node.js backend…</p>
      </div>
    );
  }

  const activeDomain = catalog.domains.find((d) => d.id === draftConfig.domainId) ?? catalog.domains[0];
  const filteredOrgs = catalog.orgPresets.filter((o) => o.category === draftConfig.orgCategory);

  const toggleSkill = (skill: string) => {
    const exists = draftConfig.focusSkills.includes(skill);
    const next = exists
      ? draftConfig.focusSkills.filter((s) => s !== skill)
      : [...draftConfig.focusSkills, skill].slice(0, 6);
    updateDraftConfig({ focusSkills: next });
  };

  const addOrgValue = () => {
    const v = customValue.trim();
    if (!v || draftConfig.orgValues.includes(v)) return;
    updateDraftConfig({ orgValues: [...draftConfig.orgValues, v].slice(0, 6) });
    setCustomValue('');
  };

  const handleAnalyzeTask = async () => {
    if (!draftConfig.task.content.trim()) {
      showToast('Type or paste a task prompt first to extract focus areas.', 'info');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.analyzeTask(draftConfig.task.content, draftConfig.focusSkills);
      updateDraftConfig({
        task: { ...draftConfig.task, extractedTopics: res.extractedTopics },
      });
      showToast('Extracted key focus topics from your task (sample analyzer).', 'success');
    } catch {
      showToast('Could not analyze task right now.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadTaskFile(file);
      updateDraftConfig({
        task: {
          mode: 'uploaded',
          title: file.name.replace(/\.[^.]+$/, ''),
          content: res.content,
          fileName: res.fileName,
          fileSize: res.fileSize,
          fileType: res.fileType,
          extractedTopics: res.extractedTopics,
        },
      });
      showToast(`Uploaded "${res.fileName}" and extracted focus areas!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'File upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleNext = async () => {
    if (setupStep < 4) {
      setSetupStep(setupStep + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setLaunching(true);
    await launchSessionFromSetup();
    setLaunching(false);
  };

  const handleBack = () => {
    if (setupStep > 1) {
      setSetupStep(setupStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('landing');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 animate-fadeIn">
      {/* Stepper Header */}
      <div className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Session Setup • Step {setupStep} of 4
            </span>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {STEP_META[setupStep - 1].title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{STEP_META[setupStep - 1].subtitle}</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] font-medium text-slate-600">
            Sample Data Presets
          </span>
        </div>

        {/* Visual Progress Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEP_META.map((s) => {
            const active = setupStep === s.num;
            const done = setupStep > s.num;
            return (
              <button
                key={s.num}
                onClick={() => setSetupStep(s.num)}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : done
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-50'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    active
                      ? 'bg-white/20 text-white'
                      : done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : s.num}
                </span>
                <span className="truncate text-xs font-bold">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Body */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-card">
        {/* STEP 1: INTERVIEW TYPE */}
        {setupStep === 1 && (
          <div className="space-y-8">
            <div className="grid gap-4 md:grid-cols-2">
              {catalog.interviewTypes.map((type) => {
                const selected = draftConfig.interviewTypeId === type.id;
                const ac = getAccentClasses(type.accent, selected);
                return (
                  <button
                    key={type.id}
                    onClick={() => {
                      const defaultPersona =
                        type.id === 'hr_behavioral' || type.id === 'college_club'
                          ? 'rohan'
                          : type.id === 'case_product'
                            ? 'meera'
                            : 'ananya';
                      updateDraftConfig({
                        interviewTypeId: type.id,
                        personaId: defaultPersona,
                        orgCategory: type.id === 'college_club' ? 'college_club' : draftConfig.orgCategory,
                      });
                    }}
                    className={`flex flex-col rounded-2xl border p-5 text-left transition-all ${ac.card}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${ac.icon}`}>
                        {renderTypeIcon(type.icon)}
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${ac.badge}`}>
                        {type.difficulty}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-slate-900">{type.title}</h3>
                    <p className="text-xs font-medium text-indigo-600 mt-0.5">{type.subtitle}</p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{type.description}</p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                      <div className="flex flex-wrap gap-1.5">
                        {type.evaluates.slice(0, 3).map((tag) => (
                          <span key={tag} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500">
                        <Clock className="h-3 w-3" /> {type.durationRange}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-6 md:grid-cols-2 border-t border-slate-100 pt-6">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Experience Level</label>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {EXPERIENCE_LEVELS.map((lvl) => {
                    const active = draftConfig.experienceLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        onClick={() => updateDraftConfig({ experienceLevel: lvl.id })}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{lvl.label}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">{lvl.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Target Duration</label>
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  {([10, 20, 30] as InterviewDuration[]).map((mins) => {
                    const active = draftConfig.durationMinutes === mins;
                    return (
                      <button
                        key={mins}
                        onClick={() => updateDraftConfig({ durationMinutes: mins })}
                        className={`flex flex-col items-center justify-center rounded-xl border py-4 px-2 transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        <span className="font-display text-xl font-extrabold">{mins}</span>
                        <span className={`text-[11px] font-medium ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                          min • {mins === 10 ? '3 Qs' : '4 Qs'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-[11px] text-slate-500">
                  Adaptive follow-ups may add 1–2 probing questions automatically based on your answers.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: DOMAIN & ROLE */}
        {setupStep === 2 && (
          <div className="space-y-8">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Select Domain</label>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {catalog.domains.map((domain) => {
                  const selected = draftConfig.domainId === domain.id;
                  return (
                    <button
                      key={domain.id}
                      onClick={() =>
                        updateDraftConfig({
                          domainId: domain.id,
                          role: domain.roles[0],
                          focusSkills: domain.skills.slice(0, 3),
                        })
                      }
                      className={`rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/15'
                          : 'border-slate-200 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <div className="font-display text-sm font-bold text-slate-900">{domain.name}</div>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">{domain.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 border-t border-slate-100 pt-6">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Target Role in {activeDomain.name}
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeDomain.roles.map((role) => {
                    const active = draftConfig.role === role;
                    return (
                      <button
                        key={role}
                        onClick={() => updateDraftConfig({ role })}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:border-indigo-200'
                        }`}
                      >
                        {role}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4">
                  <label className="text-xs font-semibold text-slate-600">Or type a custom role</label>
                  <input
                    type="text"
                    value={draftConfig.role}
                    onChange={(e) => updateDraftConfig({ role: e.target.value })}
                    placeholder="e.g., Robotics Club Firmware Lead"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Focus Skills</label>
                  <span className="text-[11px] font-medium text-slate-400">{draftConfig.focusSkills.length}/6 selected</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeDomain.skills.map((skill) => {
                    const active = draftConfig.focusSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        onClick={() => toggleSkill(skill)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-teal-500 bg-teal-50 text-teal-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {active && <Check className="h-3 w-3 text-teal-600" />}
                        {skill}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Selected skills prioritize your MCQ warm-up sprint and keyword feedback inside the report.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: COMPANY OR COLLEGE CLUB */}
        {setupStep === 3 && (
          <div className="space-y-6">
            {/* Category toggle */}
            <div className="inline-flex w-full sm:w-auto rounded-2xl border border-slate-200 bg-slate-50 p-1">
              <button
                onClick={() => {
                  const first = catalog.orgPresets.find((o) => o.category === 'company');
                  updateDraftConfig({
                    orgCategory: 'company',
                    orgName: first?.name ?? '',
                    orgRoleContext: first?.roleContext ?? '',
                    orgValues: first?.values ?? [],
                    orgNotes: first?.typicalFocus ?? '',
                  });
                }}
                className={`flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  draftConfig.orgCategory === 'company'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="h-4 w-4" /> Company / Startup
              </button>
              <button
                onClick={() => {
                  const first = catalog.orgPresets.find((o) => o.category === 'college_club');
                  updateDraftConfig({
                    orgCategory: 'college_club',
                    orgName: first?.name ?? '',
                    orgRoleContext: first?.roleContext ?? '',
                    orgValues: first?.values ?? [],
                    orgNotes: first?.typicalFocus ?? '',
                  });
                }}
                className={`flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  draftConfig.orgCategory === 'college_club'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="h-4 w-4" /> College Club / Chapter
              </button>
            </div>

            {/* Quick presets */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quick-fill Sample Profiles
                </label>
                <span className="text-[11px] font-medium text-indigo-600">Clearly marked sample records</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredOrgs.map((preset) => {
                  const active = draftConfig.orgName === preset.name;
                  return (
                    <button
                      key={preset.id}
                      onClick={() =>
                        updateDraftConfig({
                          orgName: preset.name,
                          orgRoleContext: preset.roleContext,
                          orgValues: preset.values,
                          orgNotes: preset.typicalFocus,
                        })
                      }
                      className={`rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/15'
                          : 'border-slate-200 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-display text-sm font-bold text-slate-900">{preset.name}</div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {preset.sampleLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{preset.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editable Details */}
            <div className="grid gap-4 sm:grid-cols-2 border-t border-slate-100 pt-6">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  {draftConfig.orgCategory === 'company' ? 'Company Name' : 'College Club / Committee Name'}
                </label>
                <input
                  type="text"
                  value={draftConfig.orgName}
                  onChange={(e) => updateDraftConfig({ orgName: e.target.value })}
                  placeholder={draftConfig.orgCategory === 'company' ? 'e.g., Swiggy, Microsoft, Startup' : 'e.g., GDG VIT, E-Cell'}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">Optional Website / JD Link Note</label>
                <input
                  type="text"
                  value={draftConfig.orgLink ?? ''}
                  onChange={(e) => updateDraftConfig({ orgLink: e.target.value })}
                  placeholder="https://careers.example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700">Team / Role Context</label>
                <input
                  type="text"
                  value={draftConfig.orgRoleContext}
                  onChange={(e) => updateDraftConfig({ orgRoleContext: e.target.value })}
                  placeholder="What is this team or club working on right now?"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700">What They Typically Ask / Job Description Notes</label>
                <textarea
                  rows={3}
                  value={draftConfig.orgNotes}
                  onChange={(e) => updateDraftConfig({ orgNotes: e.target.value })}
                  placeholder="Paste key responsibilities, tech expectations, or audition notes..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700">Key Values / Culture Keywords</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {draftConfig.orgValues.map((val) => (
                    <span
                      key={val}
                      className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200"
                    >
                      {val}
                      <button
                        onClick={() => updateDraftConfig({ orgValues: draftConfig.orgValues.filter((v) => v !== val) })}
                        className="hover:text-rose-600"
                        aria-label={`Remove ${val}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={customValue}
                      onChange={(e) => setCustomValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addOrgValue();
                        }
                      }}
                      placeholder="Add value..."
                      className="w-28 rounded-full border border-slate-200 px-3 py-1 text-xs outline-none focus:border-indigo-500"
                    />
                    <button
                      onClick={addOrgValue}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-700"
                      aria-label="Add value"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: UPLOAD OR TYPE INTERVIEW TASK */}
        {setupStep === 4 && (
          <div className="space-y-6">
            {/* Mode Switch */}
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { id: 'generated' as const, label: 'Auto-Generate Prompt', desc: 'Based on your role & org', icon: <Wand2 className="h-4 w-4" /> },
                { id: 'typed' as const, label: 'Type / Paste Task', desc: 'Assignment, audition or JD', icon: <FileText className="h-4 w-4" /> },
                { id: 'uploaded' as const, label: 'Upload Task File', desc: '.txt, .md, .pdf, .docx', icon: <Upload className="h-4 w-4" /> },
              ].map((m) => {
                const active = draftConfig.task.mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => updateDraftConfig({ task: { ...draftConfig.task, mode: m.id } })}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/15'
                        : 'border-slate-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <div className={`mt-0.5 rounded-lg p-2 ${active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {m.icon}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{m.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{m.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {draftConfig.task.mode === 'generated' && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-6 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-indigo-600" />
                <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                  We'll craft a tailored {draftConfig.role} interview prompt automatically
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600">
                  Questions will reference <strong>{draftConfig.orgName || 'your organization'}</strong> and your selected focus skills: {draftConfig.focusSkills.join(', ')}.
                </p>
              </div>
            )}

            {draftConfig.task.mode === 'uploaded' && (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileChange(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/30 p-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/60"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
                {uploading ? (
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
                ) : (
                  <Upload className="mx-auto h-8 w-8 text-indigo-500" />
                )}
                <p className="mt-3 text-sm font-bold text-slate-800">
                  {draftConfig.task.fileName
                    ? `Uploaded: ${draftConfig.task.fileName}`
                    : 'Click to browse or drag & drop your interview task'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Max 5 MB • `.txt` & `.md` parse instantly; `.pdf/.docx` preview file metadata in sample mode.
                </p>
              </div>
            )}

            {(draftConfig.task.mode === 'typed' || draftConfig.task.mode === 'uploaded') && (
              <div className="space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <label className="text-xs font-bold text-slate-700">Quick-fill Sample Tasks</label>
                    <span className="text-[11px] text-slate-400">One click to test task-based questions</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {catalog.sampleTasks.map((sample) => (
                      <button
                        key={sample.id}
                        onClick={() =>
                          updateDraftConfig({
                            task: {
                              ...draftConfig.task,
                              mode: 'typed',
                              title: sample.title,
                              content: sample.content,
                            },
                          })
                        }
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Task / Assignment Title</label>
                  <input
                    type="text"
                    value={draftConfig.task.title}
                    onChange={(e) =>
                      updateDraftConfig({ task: { ...draftConfig.task, title: e.target.value } })
                    }
                    placeholder="e.g., Campus Hackathon Event Dashboard Take-Home"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Task Details / Problem Statement</label>
                    <button
                      onClick={handleAnalyzeTask}
                      disabled={analyzing}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                    >
                      {analyzing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                      Extract Focus Areas
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={draftConfig.task.content}
                    onChange={(e) =>
                      updateDraftConfig({ task: { ...draftConfig.task, content: e.target.value } })
                    }
                    placeholder="Paste your take-home prompt, case study, club audition brief, or project summary..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-sm leading-relaxed outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>
            )}

            {/* Extracted Focus Areas */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <Tag className="h-3.5 w-3.5 text-indigo-600" />
                Extracted Focus Areas (Sample Analyzer)
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {(draftConfig.task.extractedTopics.length > 0
                  ? draftConfig.task.extractedTopics
                  : draftConfig.focusSkills
                ).map((topic) => (
                  <span
                    key={topic}
                    className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Footer */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          {setupStep === 1 ? 'Back Home' : 'Previous'}
        </button>

        <button
          onClick={handleNext}
          disabled={launching}
          className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60 active:scale-[0.98]"
        >
          {launching ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Creating Session…
            </>
          ) : setupStep === 4 ? (
            <>
              Continue to MCQ Warm-up <ArrowRight className="h-4 w-4" />
            </>
          ) : (
            <>
              Next Step <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
