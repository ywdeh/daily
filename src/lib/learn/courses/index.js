// Every course, in the order they're offered on the learn page.
// To add a language: make a folder like de/ (index.js, units.js, ru.js, words.js), import
// it here and add it to the list. Its id is where its progress is saved: never change it.
import { buildCourse } from '../build.js';
import sr from './sr/index.js';
import de from './de/index.js';

/** @type {import('../build.js').Course[]} */
export const COURSE_LIST = [sr, de].map(buildCourse);

/** @type {Record<string, import('../build.js').Course>} */
export const COURSES = Object.fromEntries(COURSE_LIST.map((c) => [c.id, c]));

/** The course anyone starts on, until they pick another. */
export const FIRST_COURSE = COURSE_LIST[0].id;

/** A course by id, or the first one when the id is unknown (a course taken away). */
export const courseOf = (id) => COURSES[id] ?? COURSES[FIRST_COURSE];
