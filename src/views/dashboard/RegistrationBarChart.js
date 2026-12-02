import React, { useEffect, useState } from 'react';
import { BarChart } from '@mui/x-charts/BarChart';
import { useXScale, useYScale } from '@mui/x-charts/hooks';
import { Box, Typography, CircularProgress, Chip } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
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

const CARD_SX = {
  borderRadius: 3,
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
};

const RegistrationBarChart = ({ title, dataKey, seriesKey, seriesLabel, accentColor = '#6366F1' }) => {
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

  const totalCount = data.reduce((sum, item) => sum + (Number(item[seriesKey]) || 0), 0);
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
    height: 290,
  };

  if (loading) {
    return (
      <Card sx={CARD_SX}>
        <CardContent sx={{ p: 3, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 340 }}>
          <CircularProgress size={32} />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card sx={CARD_SX}>
        <CardContent sx={{ p: 3 }}>
          <Typography color="error">{`Error: ${error}`}</Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={CARD_SX}>
      <CardContent sx={{ p: 2.75 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5, gap: 1 }}>
          <div>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {title}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Daily registration trend
            </Typography>
          </div>
          <Chip
            label={`Total: ${totalCount}`}
            size="small"
            sx={{
              fontWeight: 600,
              backgroundColor: alpha(accentColor, 0.12),
              color: accentColor,
            }}
          />
        </Box>
        <Box sx={{ width: '100%' }}>
          <BarChart
            dataset={data}
            xAxis={[{ scaleType: 'band', dataKey: 'date' }]}
            series={[{ dataKey: seriesKey, label: seriesLabel, color: accentColor }]}
            borderRadius={6}
            grid={{ horizontal: true }}
            {...chartSetting}
          >
            <BarTopLabels data={data} xKey="date" yKey={seriesKey} />
          </BarChart>
        </Box>
      </CardContent>
    </Card>
  );
};

export default RegistrationBarChart;

