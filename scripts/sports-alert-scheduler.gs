const SPORTS_CRON_URL = 'https://vrdflix.vercel.app/api/notifications-cron?sportsOnly=true'
const SPORTS_CRON_SECRET_PROPERTY = 'SPORTS_CRON_SECRET'

function runSportsAlerts() {
  const secret = PropertiesService.getScriptProperties().getProperty(SPORTS_CRON_SECRET_PROPERTY)
  if (!secret) throw new Error('Add SPORTS_CRON_SECRET in the Apps Script project properties first.')

  const response = UrlFetchApp.fetch(SPORTS_CRON_URL, {
    method: 'get',
    headers: { Authorization: `Bearer ${secret}` },
    muteHttpExceptions: true,
  })
  const status = response.getResponseCode()
  if (status < 200 || status >= 300) {
    throw new Error(`Sports alert check failed (${status}): ${response.getContentText()}`)
  }
}

function installSportsAlertTrigger() {
  const secret = PropertiesService.getScriptProperties().getProperty(SPORTS_CRON_SECRET_PROPERTY)
  if (!secret) throw new Error('Add SPORTS_CRON_SECRET in the Apps Script project properties first.')

  ScriptApp.getProjectTriggers()
    .filter(trigger => trigger.getHandlerFunction() === 'runSportsAlerts')
    .forEach(trigger => ScriptApp.deleteTrigger(trigger))

  ScriptApp.newTrigger('runSportsAlerts').timeBased().everyMinutes(1).create()
}
