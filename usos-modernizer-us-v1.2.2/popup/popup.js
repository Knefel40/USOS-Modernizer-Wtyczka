'use strict';

const DEFAULT_SETTINGS = {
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
};

const controls = {
  enabled: document.getElementById('enabled'),
  anonymizeSensitiveData: document.getElementById('anonymizeSensitiveData'),
  redesignGlobalUI: document.getElementById('redesignGlobalUI'),
  repairTimetable: document.getElementById('repairTimetable'),
  redesignTimetable: document.getElementById('redesignTimetable'),
  showTimeRange: document.getElementById('showTimeRange'),
  redesignEntryDialog: document.getElementById('redesignEntryDialog'),
  showAcademicTitles: document.getElementById('showAcademicTitles'),
  redesignStaffProfiles: document.getElementById('redesignStaffProfiles'),
  redesignDashboard: document.getElementById('redesignDashboard'),
  redesignGrades: document.getElementById('redesignGrades'),
  redesignRegistrations: document.getElementById('redesignRegistrations'),
  redesignUsosMail: document.getElementById('redesignUsosMail'),
  redesignStudyPages: document.getElementById('redesignStudyPages')
};

const statusDot = document.getElementById('statusDot');
const statusTitle = document.getElementById('statusTitle');
const statusDescription = document.getElementById('statusDescription');
const saveStatus = document.getElementById('saveStatus');

function render(settings) {
  for (const [key, input] of Object.entries(controls)) {
    input.checked = settings[key] === true;
    if (key !== 'enabled') input.disabled = !settings.enabled;
  }

  const active = settings.enabled && Object.entries(settings)
    .some(([key, value]) => key !== 'enabled' && value === true);
  statusDot.classList.toggle('active', active);
  statusTitle.textContent = active ? 'Rozszerzenie aktywne' : 'Rozszerzenie wyłączone';
  statusDescription.textContent = active
    ? 'Poprawki będą stosowane na usosweb.us.edu.pl.'
    : 'Możesz włączyć je ponownie w dowolnym momencie.';
}

function saveSetting(key, value) {
  saveStatus.textContent = 'Zapisywanie…';
  chrome.storage.local.set({ [key]: value }, () => {
    if (chrome.runtime.lastError) {
      saveStatus.textContent = 'Nie udało się zapisać ustawienia.';
      return;
    }
    chrome.storage.local.get(DEFAULT_SETTINGS, render);
    saveStatus.textContent = 'Ustawienia zapisane';
  });
}

chrome.storage.local.get(DEFAULT_SETTINGS, render);
for (const [key, input] of Object.entries(controls)) {
  input.addEventListener('change', () => saveSetting(key, input.checked));
}
