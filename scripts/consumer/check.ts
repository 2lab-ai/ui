// Consumer smoke test: compiled against the installed package (packed tarball or registry), not the source.
import { type ContextWindowData, fmtTokens, UiContextWindow } from '@2lab.ai/ui';
import { type ActionNodeData, nodeInitials, UiActionNode } from '@2lab.ai/ui/action-node';
import { UiAgentInbox } from '@2lab.ai/ui/agent-inbox';
import { type AgentIslandData, islandClock, UiAgentIsland } from '@2lab.ai/ui/agent-island';
import { UiAgentQueue } from '@2lab.ai/ui/agent-queue';
import { UiAgentRun } from '@2lab.ai/ui/agent-run';
import { type AgentSteeringData, steerEnterAction, UiAgentSteering } from '@2lab.ai/ui/agent-steering';
import { type AgentTreeData, buildTree, UiAgentTree } from '@2lab.ai/ui/agent-tree';
import { UiAiAnswer } from '@2lab.ai/ui/ai-answer';
import { type AppBarData, appBarInitials, UiAppBar } from '@2lab.ai/ui/app-bar';
import { type ApprovalCardData, toPreview, UiApprovalCard } from '@2lab.ai/ui/approval-card';
import {
  type ArtifactClosedDetail,
  type ArtifactViewerData,
  peekHtml,
  stepIndex,
  UiArtifactViewer,
} from '@2lab.ai/ui/artifact-viewer';
import { type AsciiWakeData, asciiRamp, UiAsciiWake } from '@2lab.ai/ui/ascii-wake';
import { type AuthCardData, authCardHtml, UiAuthCard } from '@2lab.ai/ui/auth-card';
import { type BarChartData, niceScale, UiBarChart } from '@2lab.ai/ui/bar-chart';
import { UiBorderBeam } from '@2lab.ai/ui/border-beam';
import { UiBotAvatar } from '@2lab.ai/ui/bot-avatar';
import {
  type BreadcrumbsData,
  type BreadcrumbsSelect,
  breadcrumbVisible,
  UiBreadcrumbs,
} from '@2lab.ai/ui/breadcrumbs';
import { type ChoiceFormData, choiceFormLocked, UiChoiceForm } from '@2lab.ai/ui/choice-form';
import { type CompactBreakdownData, fmtShare, UiCompactBreakdown } from '@2lab.ai/ui/compact-breakdown';
import { type ComposerData, composerEnterAction, UiComposer } from '@2lab.ai/ui/composer';
import { UiContextWindow as UiContextWindowSub } from '@2lab.ai/ui/context-window';
import { type ConversationData, initialOf, UiConversation } from '@2lab.ai/ui/conversation';
import { type CopyFieldData, copyMiddle, UiCopyField } from '@2lab.ai/ui/copy-field';
import { type DeckNavData, deckClamp, UiDeckNav } from '@2lab.ai/ui/deck-nav';
import { type DialData, dialFraction, dialTickCount, UiDial } from '@2lab.ai/ui/dial';
import {
  type DialogCloseDetail,
  type DialogClosedDetail,
  type DialogViewport,
  dialogSize,
  UiDialog,
} from '@2lab.ai/ui/dialog';
import { type DisclosureToggle, UiDisclosure } from '@2lab.ai/ui/disclosure';
import { UiDistortionWave } from '@2lab.ai/ui/distortion-wave';
import { type DockData, dockSplit, UiDock } from '@2lab.ai/ui/dock';
import { type DotGridData, dotCounts, dotSummary, UiDotGrid } from '@2lab.ai/ui/dot-grid';
import { clampDrawerWidth, DRAWER_MORPH_MS, type DrawerMode, type DrawerViewport, UiDrawer } from '@2lab.ai/ui/drawer';
import { type ElapsedData, type ElapsedPrecision, elapsedText, fmtSpanCoarse, UiElapsed } from '@2lab.ai/ui/elapsed';
import { EPISODE_ARM_MS, type EpisodeLogData, episodeDays, UiEpisodeLog } from '@2lab.ai/ui/episode-log';
import { type FileItem, fileMeta, UiFileCard } from '@2lab.ai/ui/file-card';
import {
  GOAL_ARM_MS,
  type GoalCardData,
  type GoalEditDetail,
  type GoalMoveDetail,
  goalDropIndex,
  goalMetaHtml,
  goalQueueMove,
  UiGoalCard,
} from '@2lab.ai/ui/goal-card';
import { UiGooey, UiGooeyItem } from '@2lab.ai/ui/gooey';
import { type GreebleConfig, greebleConfigOf, UiGreeble } from '@2lab.ai/ui/greeble';
import { type GreebleInstrumentKind, greebleInstrumentKind, UiGreebleInstrument } from '@2lab.ai/ui/greeble-instrument';
import { greebleMarkup, UiGreebleStudio } from '@2lab.ai/ui/greeble-studio';
import { type HovercardDetail, hovercardDelay, UiHovercard } from '@2lab.ai/ui/hovercard';
import { type IconName, icon } from '@2lab.ai/ui/icons';
import { compareText, type ImageCompareData, UiImageCompare } from '@2lab.ai/ui/image-compare';
import { UiImageReveal } from '@2lab.ai/ui/image-reveal';
import { KIT_CLASSES, kitCss } from '@2lab.ai/ui/kit';
import { filterPages, type KnowledgePagesData, UiKnowledgePages } from '@2lab.ai/ui/knowledge-pages';
import { type LineChartData, niceTicks, UiLineChart } from '@2lab.ai/ui/line-chart';
import { type LogScrollerData, logJumpText, UiLogScroller } from '@2lab.ai/ui/log-scroller';
import { UiMagnetic } from '@2lab.ai/ui/magnetic';
import { type MediaGridData, type MediaOpenDetail, mediaLabel, UiMediaGrid } from '@2lab.ai/ui/media-grid';
import { UiMemoryPanel } from '@2lab.ai/ui/memory-panel';
import { applyMenuSelect, type MenuData, UiMenu } from '@2lab.ai/ui/menu';
import { UiMetal } from '@2lab.ai/ui/metal';
import { UiMetalBadge } from '@2lab.ai/ui/metal-badge';
import { UiMetalText } from '@2lab.ai/ui/metal-text';
import { type MeterData, type MeterTone, meterPercent, meterTone, UiMeter } from '@2lab.ai/ui/meter';
import type { ModelPickerData } from '@2lab.ai/ui/model-picker';
import { UiModelPicker } from '@2lab.ai/ui/model-picker';
import { createMoodReader, type MoodReading, moodShakeOf, UiMood } from '@2lab.ai/ui/mood';
import { moodHudTargetText, UiMoodHud } from '@2lab.ai/ui/mood-hud';
import { type ResourcePickerData, resourcePickerGroups, UiResourcePicker } from '@2lab.ai/ui/resource-picker';
import { type SegmentedData, segmentedOptions, UiSegmented } from '@2lab.ai/ui/segmented';
import {
  authCardCss,
  type AuthCardData as ServerAuthCardData,
  authCardHtml as serverAuthCardHtml,
} from '@2lab.ai/ui/server';
import { type SettingRowData, UiSettingRow } from '@2lab.ai/ui/setting-row';
import { applySettingsFilter, type SettingsNavData, settingMatches, UiSettingsNav } from '@2lab.ai/ui/settings-nav';
import { type SlideConfirmData, slideThreshold, UiSlideConfirm } from '@2lab.ai/ui/slide-confirm';
import { bindSound, playSound, type SoundCue, type SoundPlayer, setSound } from '@2lab.ai/ui/sound';
import { cuelumeSound, type SoundTheme, setSoundTheme, unlockSound } from '@2lab.ai/ui/sound-cuelume';
import { type SparklineData, sparkValues, UiSparkline } from '@2lab.ai/ui/sparkline';
import { fmtMetric, type StatStripData, UiStatStrip } from '@2lab.ai/ui/stat-strip';
import { STATUS_ARM_MS, type StatusBarData, UiStatusBar } from '@2lab.ai/ui/status-bar';
import { type StepTrackData, stepCaption, UiStepTrack } from '@2lab.ai/ui/step-track';
import { type TabsData, tabItems, UiTabs } from '@2lab.ai/ui/tabs';
import { type TaskPlanData, type TaskPlanMore, taskFateCounts, taskWindow, UiTaskPlan } from '@2lab.ai/ui/task-plan';
import { type TaskRunsData, taskRunTotals, UiTaskRuns } from '@2lab.ai/ui/task-runs';
import { UiThinkingOrb } from '@2lab.ai/ui/thinking-orb';
import { type TimelineData, timelineItems, timelineProgress, UiTimeline } from '@2lab.ai/ui/timeline';
import { type ToasterData, toast, UiToaster } from '@2lab.ai/ui/toaster';
import { type ToolCallData, UiToolCallCard, UiToolCallGroup } from '@2lab.ai/ui/tool-call-card';
import { tooltipDelay, UiTooltip } from '@2lab.ai/ui/tooltip';
import { UiVoiceGlow } from '@2lab.ai/ui/voice-glow';
import { UiVoicePosition } from '@2lab.ai/ui/voice-position';
import { UiVoiceRing } from '@2lab.ai/ui/voice-ring';
import { eventLanes, parseHm, UiWeekCalendar, type WeekCalendarData, weekDays } from '@2lab.ai/ui/week-calendar';
import { normGroups, UiWorkLog, type WorkLogData, workMetaHtml } from '@2lab.ai/ui/work-log';
import { UiWorking, type WorkingData, workingWords } from '@2lab.ai/ui/working';

const d: ContextWindowData = { window: 1000 };
const m: Partial<ModelPickerData> = {};
const el: HTMLElementTagNameMap['ui-memory-panel'] = document.createElement('ui-memory-panel');
const call: ToolCallData = { name: 'Read', status: 'interrupted' };
const group: HTMLElementTagNameMap['ui-tool-call-group'] = document.createElement('ui-tool-call-group');
const split: CompactBreakdownData = {
  title: 'Spend by model',
  unit: 'usd',
  parts: [{ key: 'a', label: 'a', value: 1 }],
};
const card: HTMLElementTagNameMap['ui-compact-breakdown'] = document.createElement('ui-compact-breakdown');
const ask: ApprovalCardData = { kind: 'permission', id: 'ap1', tool: 'Bash', input: { command: 'ls' } };
const approval: HTMLElementTagNameMap['ui-approval-card'] = document.createElement('ui-approval-card');
const stackCfg: ToasterData = { placement: 'bottom-right', visible: 3 };
const stack: HTMLElementTagNameMap['ui-toaster'] = document.createElement('ui-toaster');
const steer: AgentSteeringData = { running: true, items: [{ id: 'q1', text: 'note', state: 'queued' }] };
const composer: HTMLElementTagNameMap['ui-agent-steering'] = document.createElement('ui-agent-steering');
const run: AgentTreeData = { nodes: [{ id: 'm', name: 'Main', status: 'running' }], density: 'compact' };
const agents: HTMLElementTagNameMap['ui-agent-tree'] = document.createElement('ui-agent-tree');
// Primitives, the icon set and the kit.
const picker: ResourcePickerData = { label: 'Role', options: [{ value: 'reader', label: 'Reader' }] };
const seg: SegmentedData = { options: [{ value: 'd', label: 'Day' }], value: 'd' };
const tabs: TabsData = { tabs: [{ id: 'a', label: 'A' }], value: 'a' };
const menu: MenuData = { items: [{ kind: 'radio', value: 'a', label: 'A' }] };
const closed: DialogCloseDetail = { reason: 'escape' };
const hidden: DialogClosedDetail = { reason: 'hide' };
const gone: ArtifactClosedDetail = { reason: 'host' };
// The server entry's types are the auth card's own.
const serverAuth: ServerAuthCardData = {
  title: 'Sign in',
  providers: [{ id: 'sso', label: 'Continue', href: '/auth/sso' }],
};
const vvs: [DialogViewport, DrawerViewport] = ['visual', 'layout'];
const peekDetail: HovercardDetail = { trigger: document.createElement('button') };
const mode: DrawerMode = 'dock';
const toggled: DisclosureToggle = { open: true };
const glyph: IconName = 'gear';
const dlg: HTMLElementTagNameMap['ui-dialog'] = document.createElement('ui-dialog');
const drawer: HTMLElementTagNameMap['ui-drawer'] = document.createElement('ui-drawer');
// 0.6.0 surfaces.
const bar: AppBarData = { brand: { label: 'Workbench' }, status: { tone: 'done', label: 'Live' }, theme: 'light' };
const stats: StatStripData = { metrics: [{ key: 's', label: 'Sessions', value: 12 }] };
const chart: BarChartData = { title: 'Sessions', bars: [{ label: 'Mon', value: 3 }] };
const file: FileItem = { id: 'f', name: 'report.md', size: 2048 };
const shelf: ArtifactViewerData = { items: [file], layout: 'grid' };
const draft: ComposerData = { placeholder: 'Write a message…', maxLength: 4000 };
const appBar: HTMLElementTagNameMap['ui-app-bar'] = document.createElement('ui-app-bar');
const viewer: HTMLElementTagNameMap['ui-artifact-viewer'] = document.createElement('ui-artifact-viewer');
const composerEl: HTMLElementTagNameMap['ui-composer'] = document.createElement('ui-composer');
// Surfaces II (0.7.0).
const logCfg: LogScrollerData = { hasMore: true };
const log: HTMLElementTagNameMap['ui-log-scroller'] = document.createElement('ui-log-scroller');
const form: ChoiceFormData = { questions: [] };
const goal: GoalCardData = {};
const plan: TaskPlanData = { steps: [] };
const runs: TaskRunsData = { runs: [] };
const statusBar: StatusBarData = { status: 'running' };
const deck: DeckNavData = { index: 0, count: 3 };
const talk: ConversationData = { turns: [{ id: 't1', role: 'user', text: 'Hi', name: 'Ada' }] };
const work: WorkLogData = { groups: [{ id: 'g1', title: 'Build', entries: [] }] };
const convo: HTMLElementTagNameMap['ui-conversation'] = document.createElement('ui-conversation');
const worklog: HTMLElementTagNameMap['ui-work-log'] = document.createElement('ui-work-log');
// Page parts and a live time (0.9.0).
const row: SettingRowData = { key: 'theme', label: 'Theme', status: { state: 'saved' }, locked: null };
const nav: SettingsNavData = { sections: [{ id: 'general', label: 'General' }] };
const pages: KnowledgePagesData = { pages: [{ id: 'p1', title: 'Deploy checklist', aliases: ['deploy'] }] };
const episodes: EpisodeLogData = { days: [{ date: '2026-10-30', entries: [{ time: '09:12', text: 'Noted' }] }] };
const auth: AuthCardData = { title: 'Sign in', providers: [{ id: 'sso', label: 'Continue', href: '/auth/sso' }] };
const timer: ElapsedData = { since: 0, format: 'clock' };
// LG4: the pictures grid and the meter.
const shots: MediaGridData = {
  items: [{ id: 'p1', name: 'login.png', url: '/media/1', alt: 'The login screen' }],
  max: 4,
};
const opened: MediaOpenDetail = { id: 'p1', index: 0, item: shots.items[0] };
const left: MeterData = { value: 0.72, low: 0.2, high: 0.5, label: 'Remaining usage', shape: 'battery' };
const leftTone: MeterTone = meterTone(left.value, left);
const gridEl: HTMLElementTagNameMap['ui-media-grid'] = document.createElement('ui-media-grid');
const meterEl: HTMLElementTagNameMap['ui-meter'] = document.createElement('ui-meter');
// LG6 (0.14.0): the task plan as a window, the breadcrumbs, the countdown's words.
const windowed: TaskPlanData = {
  steps: [{ id: 's', label: 'S', status: 'running' }],
  max: 3,
  foot: 'none',
  more: '+2 more →',
};
const asked: TaskPlanMore = { hidden: 2, total: 5 };
const trail: BreadcrumbsData = {
  items: [
    { label: 'Home', href: '/' },
    { id: 'here', label: 'Here' },
  ],
};
const chosen: BreadcrumbsSelect = { id: 'here', index: 1, item: trail.items[1] };
const trailEl: HTMLElementTagNameMap['ui-breadcrumbs'] = document.createElement('ui-breadcrumbs');
const loose: ElapsedPrecision = 'minute';
const nextRun: ElapsedData = { until: 0, format: 'countdown', precision: loose, after: '후 복귀', atZero: '곧 복귀' };
const navEl: HTMLElementTagNameMap['ui-settings-nav'] = document.createElement('ui-settings-nav');
const authEl: HTMLElementTagNameMap['ui-auth-card'] = document.createElement('ui-auth-card');
// 0.29.0: bencho.dev's free blocks — slide to confirm, the agent island, the step track, the action node, the image
// compare and the ASCII wake.
const confirmCfg: SlideConfirmData = {
  label: 'Slide to deploy to prod',
  tone: 'danger',
  state: 'idle',
  threshold: 0.85,
};
const islandCfg: AgentIslandData = {
  title: 'soma-work',
  status: 'running',
  startedAt: 0,
  step: 'npm test',
  progress: { done: 3, total: 7 },
};
const phases: StepTrackData = {
  steps: [{ label: 'Plan', status: 'done' }, { label: 'Build' }],
  current: 1,
  progress: 0.4,
};
const cron: ActionNodeData = {
  name: 'Daily digest',
  status: 'active',
  actions: [{ id: 'run', label: 'Run now', icon: 'play' }],
};
const shotsCompare: ImageCompareData = {
  before: { src: '/a.png', alt: 'Before' },
  after: { src: '/b.png', alt: 'After' },
  position: 0.5,
};
const field: AsciiWakeData = { shape: 'field', glyphs: 'classic', activity: 0.4 };
const confirmEl: HTMLElementTagNameMap['ui-slide-confirm'] = document.createElement('ui-slide-confirm');
const islandEl: HTMLElementTagNameMap['ui-agent-island'] = document.createElement('ui-agent-island');
const trackEl: HTMLElementTagNameMap['ui-step-track'] = document.createElement('ui-step-track');
const nodeEl: HTMLElementTagNameMap['ui-action-node'] = document.createElement('ui-action-node');
const compareEl: HTMLElementTagNameMap['ui-image-compare'] = document.createElement('ui-image-compare');
const wakeEl: HTMLElementTagNameMap['ui-ascii-wake'] = document.createElement('ui-ascii-wake');
// 0.30.0: what the agent is doing now, and a value to copy.
const busy: WorkingData = { state: 'working', label: 'Reading dashboard.ts', since: 0, detail: '12.4k tokens' };
const permalink: CopyFieldData = {
  value: 'https://ui.2lab.ai/components/slide-confirm',
  label: 'Link',
  view: 'inline',
};
const workingEl: HTMLElementTagNameMap['ui-working'] = document.createElement('ui-working');
const copyEl: HTMLElementTagNameMap['ui-copy-field'] = document.createElement('ui-copy-field');
// 0.41.0: the dashboard-layout elements (patterns studied from a dashboard template, no code used).
const score: DialData = { value: 90, max: 100, label: 'Review score', delta: { value: 4 } };
const dockCfg: DockData = {
  action: { id: 'new', label: 'New task' },
  items: [
    { id: 'board', label: 'Board', icon: 'board', current: true, badge: 3 },
    { id: 'chats', label: 'Chats', icon: 'chat' },
  ],
};
const runsGrid: DotGridData = {
  rows: [{ id: 'nightly', label: 'Nightly report', cells: ['done', 'fail', 'pending'] }],
};
const tokensChart: LineChartData = { labels: ['Mon', 'Tue'], series: [{ id: 't', label: 'Tokens', values: [3, 5] }] };
const spark: SparklineData = { values: [1, 3, 2], tone: 'run' };
const today: TimelineData = {
  items: [{ id: 'a', time: '07:00', title: 'Usage report', checkable: true, checked: true }],
};
const week: WeekCalendarData = {
  start: '2026-11-09',
  events: [{ id: 'e', day: '2026-11-10', start: '09:30', title: 'Deploy window', kind: 'accent' }],
};
const dialEl: HTMLElementTagNameMap['ui-dial'] = document.createElement('ui-dial');
const dockEl: HTMLElementTagNameMap['ui-dock'] = document.createElement('ui-dock');
const dotEl: HTMLElementTagNameMap['ui-dot-grid'] = document.createElement('ui-dot-grid');
const lineEl: HTMLElementTagNameMap['ui-line-chart'] = document.createElement('ui-line-chart');
const sparkEl: HTMLElementTagNameMap['ui-sparkline'] = document.createElement('ui-sparkline');
const timelineEl: HTMLElementTagNameMap['ui-timeline'] = document.createElement('ui-timeline');
const weekEl: HTMLElementTagNameMap['ui-week-calendar'] = document.createElement('ui-week-calendar');
// Sound: the policy from the root and the subpath is one API; the Cuelume player has the SoundPlayer shape.
const player: SoundPlayer = cuelumeSound;
const cue: SoundCue = 'tap';
const theme: SoundTheme = 'mech';
setSound({ player, enabled: false });
// 0.50.0: reorder and edit a queued goal; a composer that stays one line until it gets focus.
const goalMove: GoalMoveDetail = { id: 'q1', from: 0, to: 1, order: goalQueueMove(['q1', 'q2'], 0, 1) };
const goalEdit: GoalEditDetail = { id: 'q1', objective: 'Audit contrast' };
const goalDrop: number = goalDropIndex([10, 40], 0, 50);
const composerFolded: boolean = composerEl.collapsed;
// 0.54.0: Greeble Systems — the instrument wall, one instrument, the customize panel.
const greebleFx: HTMLElementTagNameMap['ui-greeble'] = document.createElement('ui-greeble');
const greebleInstrumentFx: HTMLElementTagNameMap['ui-greeble-instrument'] =
  document.createElement('ui-greeble-instrument');
const greebleStudioFx: HTMLElementTagNameMap['ui-greeble-studio'] = document.createElement('ui-greeble-studio');
const greebleCfg: GreebleConfig = greebleConfigOf({ colorPreset: 'Whiteout', seed: 42 });
const greebleKind: GreebleInstrumentKind = greebleInstrumentKind('radar');
const greebleCode: string = greebleMarkup(greebleCfg);
// 0.49.0: mood recognition (a heuristic reader, no model) and its HUD.
const moodFx: HTMLElementTagNameMap['ui-mood'] = document.createElement('ui-mood');
const moodHudFx: HTMLElementTagNameMap['ui-mood-hud'] = document.createElement('ui-mood-hud');
const moodReader = createMoodReader({ scope: moodFx, baselineKey: null, onReading: (r: MoodReading) => r.reaction });
const moodShake: number = moodShakeOf([], 0, { speed: 700, pressGap: 900, n: 0 });
const moodHudName: string | null = moodHudTargetText({
  tag: 'button',
  id: 'pay',
  role: '',
  disabled: true,
  invalid: false,
});
// 0.44.0: the Libraries.dev effects.
const voicePositionFx: HTMLElementTagNameMap['ui-voice-position'] = document.createElement('ui-voice-position');
const voiceRingFx: HTMLElementTagNameMap['ui-voice-ring'] = document.createElement('ui-voice-ring');
const voiceGlowFx: HTMLElementTagNameMap['ui-voice-glow'] = document.createElement('ui-voice-glow');
const imageRevealFx: HTMLElementTagNameMap['ui-image-reveal'] = document.createElement('ui-image-reveal');
const metalBadgeFx: HTMLElementTagNameMap['ui-metal-badge'] = document.createElement('ui-metal-badge');
const metalTextFx: HTMLElementTagNameMap['ui-metal-text'] = document.createElement('ui-metal-text');
const metalFx: HTMLElementTagNameMap['ui-metal'] = document.createElement('ui-metal');
const magneticFx: HTMLElementTagNameMap['ui-magnetic'] = document.createElement('ui-magnetic');
const gooeyFx: HTMLElementTagNameMap['ui-gooey'] = document.createElement('ui-gooey');
const botAvatarFx: HTMLElementTagNameMap['ui-bot-avatar'] = document.createElement('ui-bot-avatar');
const thinkingOrbFx: HTMLElementTagNameMap['ui-thinking-orb'] = document.createElement('ui-thinking-orb');
const borderBeamFx: HTMLElementTagNameMap['ui-border-beam'] = document.createElement('ui-border-beam');
const distortionWaveFx: HTMLElementTagNameMap['ui-distortion-wave'] = document.createElement('ui-distortion-wave');
const classes = [
  UiGreeble,
  UiGreebleInstrument,
  UiGreebleStudio,
  UiMood,
  UiMoodHud,
  UiVoicePosition,
  UiVoiceRing,
  UiVoiceGlow,
  UiImageReveal,
  UiMetalBadge,
  UiMetalText,
  UiMetal,
  UiMagnetic,
  UiGooeyItem,
  UiGooey,
  UiBotAvatar,
  UiThinkingOrb,
  UiBorderBeam,
  UiDistortionWave,
  UiDial,
  UiDock,
  UiDotGrid,
  UiLineChart,
  UiSparkline,
  UiTimeline,
  UiWeekCalendar,
  UiWorking,
  UiCopyField,
  UiSlideConfirm,
  UiAgentIsland,
  UiStepTrack,
  UiActionNode,
  UiImageCompare,
  UiAsciiWake,
  UiAgentInbox,
  UiAgentQueue,
  UiAgentRun,
  UiAgentSteering,
  UiAgentTree,
  UiAiAnswer,
  UiApprovalCard,
  UiCompactBreakdown,
  UiContextWindowSub,
  UiMemoryPanel,
  UiModelPicker,
  UiToaster,
  UiToolCallCard,
  UiToolCallGroup,
  UiSegmented,
  UiResourcePicker,
  UiTabs,
  UiMenu,
  UiTooltip,
  UiHovercard,
  UiDialog,
  UiDrawer,
  UiDisclosure,
  UiAppBar,
  UiStatStrip,
  UiBarChart,
  UiFileCard,
  UiArtifactViewer,
  UiComposer,
  UiLogScroller,
  UiChoiceForm,
  UiGoalCard,
  UiTaskPlan,
  UiTaskRuns,
  UiStatusBar,
  UiDeckNav,
  UiConversation,
  UiWorkLog,
  UiSettingRow,
  UiSettingsNav,
  UiKnowledgePages,
  UiEpisodeLog,
  UiAuthCard,
  UiElapsed,
  UiMediaGrid,
  UiMeter,
  UiBreadcrumbs,
];
console.log(
  typeof bindSound,
  typeof playSound,
  cue,
  theme,
  typeof setSoundTheme,
  typeof unlockSound,
  UiContextWindow.name,
  classes.length,
  fmtTokens(1500),
  d.window,
  m,
  el.tagName,
  call.name,
  group.tagName,
  split.parts.length,
  card.tagName,
  fmtShare(0.4),
  ask.id,
  approval.tagName,
  toPreview({ command: 'ls' }).command,
  stackCfg.visible,
  stack.tagName,
  typeof toast.success,
  steer.items?.length,
  composer.tagName,
  steerEnterAction({ key: 'Enter', shiftKey: false, metaKey: false, ctrlKey: false, altKey: false }),
  buildTree(run.nodes).all.length,
  agents.tagName,
  segmentedOptions(seg).length,
  resourcePickerGroups(picker.options).size,
  tabItems(tabs).length,
  applyMenuSelect(menu.items, 0)[0].checked,
  closed.reason,
  dialogSize('lg'),
  vvs.join(),
  DRAWER_MORPH_MS,
  clampDrawerWidth(100, 320, 960, 1280),
  mode,
  toggled.open,
  tooltipDelay('200'),
  hovercardDelay('200'),
  peekDetail.trigger.tagName,
  icon(glyph).length,
  KIT_CLASSES.length,
  kitCss.length,
  dlg.tagName,
  drawer.tagName,
  bar.status?.label,
  appBarInitials('Mina Park'),
  stats.metrics.length,
  fmtMetric(1234),
  chart.bars.length,
  niceScale(17).max,
  fileMeta(file, 0),
  shelf.items.length,
  stepIndex(0, 1, 3),
  draft.maxLength,
  composerEnterAction({ key: 'Enter', shiftKey: true, metaKey: false, ctrlKey: false, altKey: false }),
  appBar.tagName,
  viewer.tagName,
  composerEl.tagName,
  logCfg.hasMore,
  log.tagName,
  logJumpText(2),
  form.questions.length,
  goal,
  GOAL_ARM_MS,
  goalMove.order,
  goalEdit.objective,
  goalDrop,
  composerFolded,
  plan.steps.length,
  taskFateCounts(plan.steps),
  runs.runs.length,
  taskRunTotals(runs.runs),
  statusBar.status,
  STATUS_ARM_MS,
  deck.count,
  deckClamp(5, deck.count),
  talk.turns.length,
  initialOf('Ada'),
  convo.tagName,
  normGroups(work.groups).length,
  worklog.tagName,
  row.label,
  nav.sections.length,
  settingMatches('Default model', 'model'),
  typeof applySettingsFilter,
  filterPages(pages.pages, 'deploy').length,
  episodeDays(episodes.days).length,
  EPISODE_ARM_MS,
  authCardHtml(auth).length,
  serverAuthCardHtml(serverAuth, { page: true }).length,
  authCardCss.length,
  hidden.reason,
  gone.reason,
  peekHtml(file, 'en').length,
  choiceFormLocked('Only the session owner can answer'),
  goalMetaHtml(['Day 3', { label: 'Budget', value: '$4.20' }]).length,
  workMetaHtml(['Done in 3m']).length,
  elapsedText(timer, 61_000),
  navEl.tagName,
  authEl.tagName,
  mediaLabel(shots.items[0], 1, 1, 0),
  opened.index,
  meterPercent(left.value, left),
  leftTone,
  gridEl.tagName,
  meterEl.tagName,
  taskWindow(windowed.steps, windowed.max ?? 0).hidden,
  asked.total,
  breadcrumbVisible(trail.items.length, false).length,
  chosen.index,
  trailEl.tagName,
  elapsedText(nextRun, 0),
  fmtSpanCoarse(80 * 60_000, 'ko'),
  slideThreshold(confirmCfg.threshold),
  islandClock(62_000),
  islandCfg.title,
  stepCaption(phases.steps, phases.current),
  nodeInitials(cron.name),
  compareText(shotsCompare.position ?? 0.5),
  asciiRamp(field.glyphs).length,
  confirmEl.tagName,
  islandEl.tagName,
  trackEl.tagName,
  nodeEl.tagName,
  compareEl.tagName,
  wakeEl.tagName,
  workingWords(busy.state, busy.label),
  copyMiddle(permalink.value, 24),
  workingEl.tagName,
  copyEl.tagName,
  dialFraction(score.value, score),
  dialTickCount(40),
  dockSplit(dockCfg.items, 4).shown.length,
  dotCounts(runsGrid.rows).total,
  dotSummary(dotCounts(runsGrid.rows), 'en'),
  niceTicks(0, 5).ticks.length,
  sparkValues('1,2,3').length,
  spark.values.length,
  timelineProgress(timelineItems(today)).total,
  eventLanes(week.events).size,
  parseHm('09:30'),
  weekDays(week.start, 7).length,
  tokensChart.series.length,
  dialEl.tagName,
  dockEl.tagName,
  dotEl.tagName,
  lineEl.tagName,
  sparkEl.tagName,
  timelineEl.tagName,
  weekEl.tagName,
  distortionWaveFx.tagName,
  borderBeamFx.tagName,
  thinkingOrbFx.tagName,
  botAvatarFx.tagName,
  gooeyFx.tagName,
  magneticFx.tagName,
  metalFx.tagName,
  metalTextFx.tagName,
  metalBadgeFx.tagName,
  imageRevealFx.tagName,
  voiceGlowFx.tagName,
  voiceRingFx.tagName,
  voicePositionFx.tagName,
  moodFx.tagName,
  moodHudFx.tagName,
  moodReader.running,
  moodShake,
  moodHudName,
  greebleFx.tagName,
  greebleInstrumentFx.tagName,
  greebleStudioFx.tagName,
  greebleKind,
  greebleCode,
);
