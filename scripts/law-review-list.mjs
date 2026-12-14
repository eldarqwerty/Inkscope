import { LAW_BASE_CHECKED_ON, LAW_REFS, lawLabel, lawUrl } from '../shared/kzLaw.js';

const sources = Object.keys(LAW_REFS).map(id => ({
  id, article: lawLabel(id, 'en'), source: lawUrl(id),
}));
console.log(JSON.stringify({ lastRecordedReview: LAW_BASE_CHECKED_ON, references: sources }, null, 2));
