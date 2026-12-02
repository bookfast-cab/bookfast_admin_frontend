import React from 'react';
import RegistrationBarChart from './RegistrationBarChart';

const CustomerRegistrations = () => (
  <RegistrationBarChart
    title="Customers Registered in the Last 7 Days"
    dataKey="customerRegistrations"
    seriesKey="users"
    seriesLabel="Customers Registered"
    accentColor="#6366F1"
  />
);

export default CustomerRegistrations;
