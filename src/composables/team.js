import { ref, computed, watch } from 'vue';

export function useTeamStatus(teamStatus) {
  const activeTeam = ref('');

  // 计算当前选中队伍的成员列表
  const currentTeamMembers = computed(() => {
    if (!activeTeam.value) return [];
    const team = teamStatus.value.find(team => team.teamName === activeTeam.value);
    return team ? team.members : [];
  });

  // 当teamStatus变化时，如果没有选中队伍，则默认选中第一个队伍
  watch(teamStatus, (newTeams) => {
    if (newTeams.length > 0 && !activeTeam.value) {
      activeTeam.value = newTeams[0].teamName;
    }
  }, { immediate: true });

  return {
    activeTeam,
    currentTeamMembers
  };
}