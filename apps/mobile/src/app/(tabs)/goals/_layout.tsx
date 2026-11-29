import { Stack } from 'expo-router';

// A link straight to one goal still has the list under it, so Back and delete have somewhere to go.
export const unstable_settings = { anchor: 'index' };

export default function GoalsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
