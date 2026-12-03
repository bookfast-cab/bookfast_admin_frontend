import React from 'react';
import RegistrationBarChart from './RegistrationBarChart';

const BarsDataset = () => (
  <RegistrationBarChart
    title="Drivers Registered in the Last 7 Days"
    dataKey="driverRegistrations"
    seriesKey="drivers"
    seriesLabel="Drivers Registered"
  />
);

export default BarsDataset;
