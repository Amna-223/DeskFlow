// Public pricing plans (no authentication). Static data: the plans are product configuration, not tenant data.
const PLANS = [
  {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    currency: 'USD',
    description: 'For small teams that are getting started.',
    features: ['Up to 3 agents', '100 tickets per month', 'Email notifications', 'Community support'],
  },
  {
    id: 'pro',
    name: 'Pro',
    priceMonthly: 29,
    currency: 'USD',
    description: 'For growing support teams.',
    features: ['Up to 20 agents', 'Unlimited tickets', 'Live updates and typing indicators', 'Audit log', 'Priority support'],
    highlighted: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    priceMonthly: 99,
    currency: 'USD',
    description: 'For large companies with strict needs.',
    features: ['Unlimited agents', 'Unlimited tickets', 'Dedicated support', 'Custom data retention', 'SLA 99.9%'],
  },
];

exports.list = (req, res) => res.json({ data: PLANS });
