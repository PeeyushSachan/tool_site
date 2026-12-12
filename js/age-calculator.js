(() => {
  const birthDate = document.querySelector('#age-birth-date');
  if (!birthDate) return;

  const elements = {
    birthDate,
    asOfDate: document.querySelector('#age-as-of-date'),
    status: document.querySelector('#age-status'),
    years: document.querySelector('#age-years'),
    months: document.querySelector('#age-months'),
    days: document.querySelector('#age-days'),
    totalDays: document.querySelector('#age-total-days'),
    totalMonths: document.querySelector('#age-total-months'),
    totalWeeks: document.querySelector('#age-total-weeks'),
    totalHours: document.querySelector('#age-total-hours'),
    untilBirthday: document.querySelector('#age-next-birthday-days'),
    nextBirthdayDate: document.querySelector('#age-next-birthday-date'),
  };

  function todayString() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function setStatus(message, type = '') {
    elements.status.textContent = message;
    elements.status.className = `helper-status${type ? ` ${type}` : ''}`;
  }

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, month - 1, day);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return { year, month, day };
  }

  function utcDate(year, monthIndex, day) {
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, monthIndex, day);
    return date;
  }

  function dateToDayNumber({ year, month, day }) {
    return utcDate(year, month - 1, day).getTime() / 86_400_000;
  }

  function addCalendarMonths(dateParts, count) {
    const absoluteMonth = dateParts.year * 12 + dateParts.month - 1 + count;
    const year = Math.floor(absoluteMonth / 12);
    const monthIndex = ((absoluteMonth % 12) + 12) % 12;
    const month = monthIndex + 1;
    const day = Math.min(dateParts.day, utcDate(year, month, 0).getUTCDate());
    return { year, month, day };
  }

  function clearResults() {
    elements.years.textContent = '—';
    elements.months.textContent = '—';
    elements.days.textContent = '—';
    elements.totalDays.textContent = '—';
    elements.totalMonths.textContent = '—';
    elements.totalWeeks.textContent = '—';
    elements.totalHours.textContent = '—';
    elements.untilBirthday.textContent = '—';
    elements.nextBirthdayDate.textContent = 'Add your birth date';
  }

  function calculateAge() {
    const birth = parseDate(elements.birthDate.value);
    const asOf = parseDate(elements.asOfDate.value);
    const today = parseDate(todayString());

    if (!elements.birthDate.value) {
      clearResults();
      setStatus('Enter your date of birth to calculate your age.');
      return;
    }
    if (!birth) {
      clearResults();
      setStatus('Enter a valid date of birth.', 'error');
      return;
    }
    if (dateToDayNumber(birth) > dateToDayNumber(today)) {
      clearResults();
      setStatus('Date of birth cannot be in the future.', 'error');
      return;
    }
    if (!asOf) {
      clearResults();
      setStatus('Choose a valid date to calculate age as of.', 'error');
      return;
    }
    if (dateToDayNumber(asOf) < dateToDayNumber(birth)) {
      clearResults();
      setStatus('Age as of date must be on or after the date of birth.', 'error');
      return;
    }

    let years = asOf.year - birth.year;
    let anniversary = addCalendarMonths(birth, years * 12);
    if (dateToDayNumber(anniversary) > dateToDayNumber(asOf)) {
      years -= 1;
      anniversary = addCalendarMonths(birth, years * 12);
    }
    let months = (asOf.year - anniversary.year) * 12 + asOf.month - anniversary.month;
    let monthAnchor = addCalendarMonths(anniversary, months);
    if (dateToDayNumber(monthAnchor) > dateToDayNumber(asOf)) {
      months -= 1;
      monthAnchor = addCalendarMonths(anniversary, months);
    }
    const days = dateToDayNumber(asOf) - dateToDayNumber(monthAnchor);

    let nextBirthday = addCalendarMonths(birth, (asOf.year - birth.year) * 12);
    if (dateToDayNumber(nextBirthday) <= dateToDayNumber(asOf)) {
      nextBirthday = addCalendarMonths(birth, (asOf.year - birth.year + 1) * 12);
    }
    const daysUntil = dateToDayNumber(nextBirthday) - dateToDayNumber(asOf);
    const birthdayLabel = utcDate(nextBirthday.year, nextBirthday.month - 1, nextBirthday.day).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    });
    const totalDays = dateToDayNumber(asOf) - dateToDayNumber(birth);
    const totalMonths = years * 12 + months;
    const totalWeeks = Math.floor(totalDays / 7);
    const totalHours = totalDays * 24;

    elements.years.textContent = String(years);
    elements.months.textContent = String(months);
    elements.days.textContent = String(days);
    elements.totalDays.textContent = totalDays.toLocaleString();
    elements.totalMonths.textContent = totalMonths.toLocaleString();
    elements.totalWeeks.textContent = totalWeeks.toLocaleString();
    elements.totalHours.textContent = totalHours.toLocaleString();
    elements.untilBirthday.textContent = daysUntil.toLocaleString();
    elements.nextBirthdayDate.textContent = `Next birthday: ${birthdayLabel}`;
    const asOfLabel = utcDate(asOf.year, asOf.month - 1, asOf.day).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    });
    setStatus(`Calculated for ${asOfLabel}.`, 'success');
  }

  elements.asOfDate.value = todayString();
  elements.birthDate.max = todayString();
  elements.birthDate.addEventListener('input', calculateAge);
  elements.asOfDate.addEventListener('input', calculateAge);
})();
