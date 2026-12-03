// Every course, in the order they're offered. A course's id is where its progress is
// saved: never change it.
import { build_course } from '../build_course.js';
import serbian from './serbian/index.js';
import german from './german/index.js';
import english from './english/index.js';

export const course_list = [serbian, german, english].map(build_course);
export const course_by_id = Object.fromEntries(course_list.map((course) => [course.id, course]));
export const first_course = course_list[0].id;
