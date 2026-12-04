import type {
  CareerOSState,
  PersonalCareerRoadmap,
  ProjectArtifact,
  ProofMission,
  SkillTruthSummary,
  StudentProfile,
} from '../types/career';
import { createSampleCareerState } from '../data/sampleStudent';

export interface ProfileValidationResult {
  valid: boolean;
  error: string | null;
}

export function validateStudentProfileInput(input: {
  name: string;
  degree: string;
  targetCareer: string;
}): ProfileValidationResult {
  if (!input.name.trim()) {
    return {
      valid: false,
      error: 'Please enter your name so your Living Skill Passport can be personalized.',
    };
  }
  if (!input.degree.trim()) {
    return {
      valid: false,
      error: 'Please specify your engineering degree or major.',
    };
  }
  if (!input.targetCareer.trim()) {
    return {
      valid: false,
      error: 'Please select or enter a target career role.',
    };
  }
  return { valid: true, error: null };
}

/**
 * Backward-compatible normalizer for profiles/states saved in older versions of localStorage.
 */
export function normalizeCareerOSState(raw: unknown): CareerOSState {
  const fallback = createSampleCareerState();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Partial<CareerOSState> & {
    profile?: Partial<StudentProfile>;
  };

  if (!candidate.profile) {
    return fallback;
  }

  const normalizedProfile: StudentProfile = {
    name: typeof candidate.profile.name === 'string' ? candidate.profile.name : '',
    degree:
      typeof candidate.profile.degree === 'string'
        ? candidate.profile.degree
        : 'B.Tech / B.E. Engineering',
    academicYear:
      typeof candidate.profile.academicYear === 'string'
        ? candidate.profile.academicYear
        : 'Year 1 (First-Year Undergraduate)',
    targetCareer:
      typeof candidate.profile.targetCareer === 'string'
        ? candidate.profile.targetCareer
        : 'Full-Stack Software Engineer',
    interests: Array.isArray(candidate.profile.interests)
      ? candidate.profile.interests.filter((x): x is string => typeof x === 'string')
      : [],
    strengths: Array.isArray(candidate.profile.strengths)
      ? candidate.profile.strengths.filter((x): x is string => typeof x === 'string')
      : [],
    goals: typeof candidate.profile.goals === 'string' ? candidate.profile.goals : '',
    claimedSkills: Array.isArray(candidate.profile.claimedSkills)
      ? candidate.profile.claimedSkills.filter((x): x is string => typeof x === 'string')
      : [],
    avatarUrl:
      typeof candidate.profile.avatarUrl === 'string'
        ? candidate.profile.avatarUrl
        : undefined,
    updatedAt:
      typeof candidate.profile.updatedAt === 'string'
        ? candidate.profile.updatedAt
        : new Date().toISOString(),
  };

  return {
    isSampleMode: Boolean(candidate.isSampleMode),
    profile: normalizedProfile,
    careerDiscovery: candidate.careerDiscovery ?? null,
    gapAnalysis: candidate.gapAnalysis ?? null,
    completedRoadmapMilestones: Array.isArray(candidate.completedRoadmapMilestones)
      ? candidate.completedRoadmapMilestones.filter((x): x is string => typeof x === 'string')
      : [],
    missions: Array.isArray(candidate.missions) ? candidate.missions : [],
    projects: Array.isArray(candidate.projects) ? candidate.projects : [],
    nextBestMove: candidate.nextBestMove ?? null,
    agentMessages: Array.isArray(candidate.agentMessages) ? candidate.agentMessages : [],
  };
}

export function computeRoadmapProgress(
  roadmap: PersonalCareerRoadmap | undefined,
  completedMilestoneIds: string[]
): { completedCount: number; totalCount: number; percentage: number } {
  const milestones = roadmap?.milestones ?? [];
  const totalCount = milestones.length;
  if (totalCount === 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }
  const completedSet = new Set(completedMilestoneIds);
  const completedCount = milestones.filter((m) => completedSet.has(m.id)).length;
  return {
    completedCount,
    totalCount,
    percentage: Math.round((completedCount / totalCount) * 100),
  };
}

export function buildPassportFilename(studentName: string): string {
  const slug = studentName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'student'}-skill-passport.md`;
}

export function generatePassportMarkdown(params: {
  profile: StudentProfile;
  truthSummary: SkillTruthSummary;
  missions: ProofMission[];
  projects: ProjectArtifact[];
  isSampleMode?: boolean;
}): string {
  const { profile, truthSummary, missions, projects, isSampleMode } = params;
  const completedMissions = missions.filter((m) => m.status === 'completed');
  const provenOnlyClaimed = truthSummary.claimed.filter(
    (skill) => !truthSummary.demonstrated.some((d) => d.toLowerCase() === skill.toLowerCase())
  );

  const lines: string[] = [
    `# CareerOS PROOF — Living Skill Passport${isSampleMode ? ' (Sample Profile)' : ''}`,
    '',
    `**Student:** ${profile.name || 'Unnamed Student'}`,
    `**Degree:** ${profile.degree || 'Engineering Undergraduate'}`,
    `**Academic Year:** ${profile.academicYear}`,
    `**Target Career:** ${profile.targetCareer || 'Not set'}`,
  ];

  if (profile.goals?.trim()) {
    lines.push(`**Career Goals:** ${profile.goals.trim()}`);
  }
  if (profile.strengths && profile.strengths.length > 0) {
    lines.push(`**Strengths:** ${profile.strengths.join(' · ')}`);
  }
  if (profile.interests.length > 0) {
    lines.push(`**Technical Interests:** ${profile.interests.join(' · ')}`);
  }

  lines.push('', '## Skill Truth Engine Summary', '');
  lines.push(
    `### Project-Backed Skills (${truthSummary.projectBacked.length})`,
    truthSummary.projectBacked.length > 0
      ? truthSummary.projectBacked.map((s) => `- ${s}`).join('\n')
      : '- None yet'
  );
  lines.push(
    '',
    `### Demonstrated Skills — Passed Practical Missions (${truthSummary.demonstrated.length})`,
    truthSummary.demonstrated.length > 0
      ? truthSummary.demonstrated.map((s) => `- ${s}`).join('\n')
      : '- None yet'
  );
  lines.push(
    '',
    `### Claimed Skills — Unverified Self-Report (${provenOnlyClaimed.length} unproven / ${truthSummary.claimed.length} total claimed)`,
    provenOnlyClaimed.length > 0
      ? provenOnlyClaimed.map((s) => `- ${s} *(Claimed only — awaiting Proof Mission)*`).join('\n')
      : '- All claimed skills have supporting Proof Mission evidence, or none listed.'
  );

  lines.push('', `## Project Portfolio (${projects.length})`, '');
  if (projects.length === 0) {
    lines.push('No project artifacts submitted yet.');
  } else {
    for (const proj of projects) {
      lines.push(`### ${proj.title}${proj.isSample ? ' *(Sample)*' : ''}`);
      lines.push(`- **Skills Evidenced:** ${proj.skills.join(', ')}`);
      if (proj.projectLink) {
        lines.push(`- **Link:** ${proj.projectLink}`);
      }
      if (proj.description) {
        lines.push(`- **Summary:** ${proj.description}`);
      }
      lines.push('');
    }
  }

  lines.push(`## Completed Proof Missions (${completedMissions.length})`, '');
  if (completedMissions.length === 0) {
    lines.push('No completed Proof Missions yet.');
  } else {
    for (const mission of completedMissions) {
      lines.push(`### ${mission.title}${mission.isSample ? ' *(Sample)*' : ''}`);
      lines.push(
        `- **Target Skills:** ${mission.targetSkills.join(', ')} (${mission.difficulty})`
      );
      if (mission.evaluation?.verdict) {
        lines.push(`- **AI Feedback Verdict:** ${mission.evaluation.verdict}`);
      }
      if (mission.evaluation?.summary) {
        lines.push(`- **AI Evaluation Notes:** ${mission.evaluation.summary}`);
      }
      lines.push('');
    }
  }

  lines.push(
    '---',
    '*Note: Proof Mission evaluations in CareerOS PROOF are AI-generated advisory feedback to support portfolio building, not official academic or industry certifications.*'
  );

  return lines.join('\n');
}
