import React, { useEffect, useState } from 'react';
import { BarChart } from '@mui/x-charts/BarChart';
import { useXScale, useYScale } from '@mui/x-charts/hooks';
import { Box, Typography, CircularProgress } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';

const BarTopLabels = ({ data, xKey, yKey }) => {
  const xScale = useXScale();
  const yScale = useYScale();
  const theme = useTheme();

  if (!xScale || !yScale) {
    return null;
  }

  return (
    <g pointerEvents="none">
      {data.map((item, index) => {
        const xBand = xScale(item[xKey]);
        const value = item[yKey];

        if (xBand === undefined || value === null || value === undefined) {
          return null;
        }

        const yPos = yScale(value);

        if (!Number.isFinite(yPos)) {
          return null;
        }

        const x = xBand + (typeof xScale.bandwidth === 'function' ? xScale.bandwidth() / 2 : 0);

        return (
          <text
            key={`${item[xKey]}-${index}`}
            x={x}
            y={yPos - 6}
            textAnchor="middle"
            fill={theme.palette.text.primary}
            fontSize={12}
            fontWeight={600}
          >
            {value}
          </text>
        );
      })}
    </g>
  );
};

const RegistrationBarChart = ({ title, dataKey, seriesKey, seriesLabel }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const getStatistics = async () => {
      try {
        const token = localStorage.getItem('access_token');

        if (!token) {
          throw new Error('Authorization token not found');
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/statistics`, {
          headers: {
            Authorization: token,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error(`Error: ${response.statusText}`);
        }

        const result = await response.json();

        if (result.success) {
          // Map API response keys to match the chart's expected keys
          const formattedData = (result.data?.[dataKey] || []).map((item) => ({
            date: item.date,
            [seriesKey]: item.count,
          }));

          setData(formattedData);
        } else {
          throw new Error(result.message || 'Failed to fetch statistics');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    getStatistics();
  }, [dataKey, seriesKey]);

  const maxCount = data.reduce((max, item) => Math.max(max, Number(item[seriesKey]) || 0), 0);
  const yAxisMax = maxCount > 0 ? Math.max(maxCount + 1, Math.ceil(maxCount * 1.15)) : 5;

  const chartSetting = {
    yAxis: [
      {
        label: 'Count',
        min: 0,
        max: yAxisMax,
        tickMinStep: 1,
      },
    ],
    height: 300,
  };

  if (loading) {
    return <CircularProgress />;
  }

  if (error) {
    return (
      <Typography color="error">
        {`Error: ${error}`}
      </Typography>
    );
  }

  return (
    <div>
      <Card sx={{ marginBottom: 4 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            {title}
          </Typography>
          <Box sx={{ width: '100%' }}>
            <BarChart
              dataset={data}
              xAxis={[{ scaleType: 'band', dataKey: 'date' }]}
              series={[{ dataKey: seriesKey, label: seriesLabel }]}
              {...chartSetting}
            >
              <BarTopLabels data={data} xKey="date" yKey={seriesKey} />
            </BarChart>
          </Box>
        </CardContent>
      </Card>
    </div>
  );
};

export default RegistrationBarChart;

