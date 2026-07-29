
const ROLES = {
  MANAGER: 'manager',
  TEAM_LEAD: 'team_lead',
  EMPLOYEE: 'employee'
};

const ROLE_VALUES = Object.values(ROLES);

const ROLE_RANK = {
  [ROLES.EMPLOYEE]: 1,
  [ROLES.TEAM_LEAD]: 2,
  [ROLES.MANAGER]: 3
};

const ROLE_LABELS = {
  [ROLES.MANAGER]: 'Manager',
  [ROLES.TEAM_LEAD]: 'Team Lead',
  [ROLES.EMPLOYEE]: 'Employee'
};

module.exports = { ROLES, ROLE_VALUES, ROLE_RANK, ROLE_LABELS };
