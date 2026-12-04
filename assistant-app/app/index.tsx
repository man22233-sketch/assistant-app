import { Redirect } from 'expo-router';
// القفل يُدار في LockGate داخل _layout، فهنا توجيه مباشر فقط
export default function Index() {
  return <Redirect href="/chat" />;
}
