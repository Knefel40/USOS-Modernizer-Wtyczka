(() => {
  'use strict';

  const namespace = (globalThis.USOSModernizer = globalThis.USOSModernizer || {});

  namespace.DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    anonymizeSensitiveData: false,
    redesignGlobalUI: true,
    repairTimetable: true,
    redesignTimetable: true,
    showTimeRange: true,
    redesignEntryDialog: true,
    showAcademicTitles: true,
    redesignStaffProfiles: true,
    redesignDashboard: true,
    redesignGrades: true,
    redesignRegistrations: true,
    redesignUsosMail: true,
    redesignStudyPages: true
  });

  namespace.log = (...args) => console.info('[USOS Modernizer]', ...args);
  namespace.warn = (...args) => console.warn('[USOS Modernizer]', ...args);
})();
