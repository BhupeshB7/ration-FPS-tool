export const SERVICES = [
  {
    slug: 'pending-ration-list',
    name: 'Pending Ration List',
    description: 'Upload two monthly FPS transaction reports and get the list of ration cards that have not yet collected this month\'s ration.',
  },
];

export function getServiceBySlug(slug) {
  return SERVICES.find((s) => s.slug === slug);
}
