export const SERVICES = [
  {
    slug: 'pending-ration-list',
    name: 'Pending Ration List',
    description: 'Compare two FPS reports and list cards missing from a newer month or newly added in a later snapshot.',
  },
];

export function getServiceBySlug(slug) {
  return SERVICES.find((s) => s.slug === slug);
}
