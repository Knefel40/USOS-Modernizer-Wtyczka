(() => {
  'use strict';

  const namespace = globalThis.USOSModernizer;
  if (!namespace || !chrome?.storage?.local) return;

  let settings = { ...namespace.DEFAULT_SETTINGS };

  function applySettings(nextSettings) {
    settings = { ...namespace.DEFAULT_SETTINGS, ...nextSettings };
    document.documentElement.classList.toggle('usos-modernizer-enabled', settings.enabled === true);

    if (settings.enabled && settings.redesignGlobalUI) {
      namespace.modules.shell.start(settings);
    } else {
      namespace.modules.shell.stop();
    }

    if (settings.enabled && settings.redesignDashboard) {
      namespace.modules.dashboard.start(settings);
    } else {
      namespace.modules.dashboard.stop();
    }

    if (settings.enabled && settings.redesignGrades) {
      namespace.modules.grades.start(settings);
    } else {
      namespace.modules.grades.stop();
    }

    if (settings.enabled && settings.redesignRegistrations) {
      namespace.modules.registrations.start(settings);
    } else {
      namespace.modules.registrations.stop();
    }

    if (settings.enabled && settings.redesignUsosMail) {
      namespace.modules.usosMail.start(settings);
    } else {
      namespace.modules.usosMail.stop();
    }

    if (settings.enabled && settings.redesignStudyPages) {
      namespace.modules.studyPages.start(settings);
    } else {
      namespace.modules.studyPages.stop();
    }

    if (settings.enabled && (
      settings.repairTimetable || settings.redesignTimetable || settings.showTimeRange ||
      settings.redesignEntryDialog || settings.showAcademicTitles
    )) {
      namespace.modules.timetable.start(settings);
    } else {
      namespace.modules.timetable.stop();
    }

    if (settings.enabled && settings.redesignStaffProfiles) {
      namespace.modules.staffProfile.start(settings);
    } else {
      namespace.modules.staffProfile.stop();
    }

    if (settings.enabled) {
      // The privacy module also masks USOS phone-notice text independently of
      // the optional, broader personal-data anonymization setting.
      namespace.modules.privacy.start(settings);
    } else {
      namespace.modules.privacy.stop();
    }
  }

  chrome.storage.local.get(namespace.DEFAULT_SETTINGS, (storedSettings) => {
    applySettings(storedSettings);
    namespace.log('Uruchomiono na USOSweb UŚ.', settings);
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    const updated = { ...settings };
    for (const [key, change] of Object.entries(changes)) updated[key] = change.newValue;
    applySettings(updated);
  });
})();
