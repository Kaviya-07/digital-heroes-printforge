import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

import {
  formatCurrency,
} from "../../../utils/currency";

export default function RevenueChart({
  data = [],
}) {
  const chartData = data.map((item) => ({
    month: item.month,
    revenue: Number(item.revenue || 0),
    orders: Number(item.orders || 0),
  }));

  return (
    <section className="min-w-0 rounded-xl
      border border-line bg-white p-5">

      <h2 className="text-lg font-semibold text-primary">
        Monthly sales
      </h2>

      <p className="mt-1 text-sm text-muted">
        Paid order value by order creation month
      </p>

      {chartData.length === 0 ? (
        <div className="flex h-72
          items-center justify-center
          text-sm text-muted">

          No sales data available.
        </div>
      ) : (
        <div className="mt-6 h-72 w-full">

          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <AreaChart
              data={chartData}
              margin={{
                top: 10,
                right: 15,
                left: 0,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient
                  id="revenueGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#168477"
                    stopOpacity={0.30}
                  />

                  <stop
                    offset="100%"
                    stopColor="#168477"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#E5E7EB"
                strokeDasharray="4 4"
                vertical={false}
              />

              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: "#687671",
                  fontSize: 11,
                }}
                tickFormatter={(value) =>
                  String(value).split(" ")[0]
                }
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                width={65}
                tick={{
                  fill: "#687671",
                  fontSize: 11,
                }}
                tickFormatter={(value) =>
                  value >= 1000
                    ? `£${value / 1000}k`
                    : `£${value}`
                }
              />

              <Tooltip
                formatter={(value) => [
                  formatCurrency(value),
                  "Paid order value",
                ]}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #DFE5E1",
                  fontSize: 12,
                }}
              />

              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#168477"
                strokeWidth={3}
                fill="url(#revenueGradient)"
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}