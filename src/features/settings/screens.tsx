'use client'

import { EditProfileForm } from './EditProfileForm'
import { LocationForm } from './LocationForm'
import { NotificationSettings } from './NotificationSettings'
import { PasswordForm } from './PasswordForm'
import { PrivacySettings } from './PrivacySettings'
import { SettingsPage, WithSettings } from './SettingsPage'

export const EditProfileScreen = () => (
  <SettingsPage title="Edit profile">{(viewer) => <EditProfileForm viewer={viewer} />}</SettingsPage>
)

export const PasswordScreen = () => (
  <SettingsPage title="Change password">{(viewer) => <PasswordForm viewer={viewer} />}</SettingsPage>
)

export const LocationScreen = () => (
  <SettingsPage title="Location settings">
    {(viewer) => (
      <WithSettings viewer={viewer}>{(settings) => <LocationForm settings={settings} />}</WithSettings>
    )}
  </SettingsPage>
)

export const PrivacyScreen = () => (
  <SettingsPage title="Privacy settings">
    {(viewer) => (
      <WithSettings viewer={viewer}>
        {(settings) => <PrivacySettings settings={settings} viewer={viewer} />}
      </WithSettings>
    )}
  </SettingsPage>
)

export const NotificationPreferencesScreen = () => (
  <SettingsPage title="Notification preferences">
    {(viewer) => (
      <WithSettings viewer={viewer}>
        {(settings) => <NotificationSettings settings={settings} />}
      </WithSettings>
    )}
  </SettingsPage>
)
