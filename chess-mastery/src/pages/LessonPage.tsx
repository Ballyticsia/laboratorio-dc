import LessonPlayer from '../exercises/LessonPlayer';
import { lessonsById } from '../curriculum';

export default function LessonPage({ id }: { id: string }) {
  return <LessonPlayer key={id} lesson={lessonsById[id]} />;
}
