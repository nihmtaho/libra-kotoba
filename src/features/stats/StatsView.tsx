import { useAtomValue, useSetAtom } from 'jotai';
import styled from 'styled-components';
import { forecastDays, heatmapDays } from '../../lib/stats';
import { decksAtom } from '../../state/decks';
import { retentionDaysAtom, retentionDeckAtom, statsAtom } from '../../state/stats';
import type { RetentionDays } from '../../db/types';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field, Label, Select } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { Pill } from '../../ui/Pill';

const RANGES: RetentionDays[] = [30, 90, 365];

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Panel = styled(Card)`
  padding: 20px;
`;

const PanelHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 18px;

  h2 {
    margin: 0;
    color: ${({ theme }) => theme.color.ink};
    font-family: ${({ theme }) => theme.font.serif};
    font-size: 24px;
    font-weight: 600;
    line-height: 1.1;
  }

  p {
    margin: 5px 0 0;
    color: ${({ theme }) => theme.color.muted};
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 10px;
  }
`;

const Scroll = styled.div`
  overflow-x: auto;
  padding-bottom: 6px;
`;

const Months = styled.div<{ $width: number }>`
  position: relative;
  width: ${({ $width }) => $width}px;
  height: 14px;
`;

const Month = styled.span`
  position: absolute;
  top: 0;
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
  line-height: 1;
`;

const Grid = styled.div`
  display: grid;
  grid-template-rows: repeat(7, 10px);
  grid-auto-flow: column;
  grid-auto-columns: 10px;
  gap: 3px;
  width: max-content;
`;

const Cell = styled.span<{ $level: number }>`
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: ${({ theme, $level }) => ($level === 0 ? theme.color.panel3 : theme.color.clay)};
  opacity: ${({ $level }) => ($level === 0 ? 1 : [0, 0.28, 0.5, 0.72, 1][$level])};
`;

const Blank = styled.span`
  width: 10px;
  height: 10px;
`;

const Legend = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
`;

const Panels = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;

  @media (max-width: 820px) {
    grid-template-columns: 1fr;
  }
`;

const Controls = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 18px;
`;

const DeckField = styled(Field)`
  flex: 1 1 190px;
`;

const Range = styled.div`
  display: flex;
  gap: 4px;
`;

const RangeButton = styled.button<{ $active: boolean }>`
  min-height: 40px;
  padding: 0 10px;
  border: 1px solid ${({ $active, theme }) => ($active ? theme.color.clayLine : theme.color.line2)};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ $active, theme }) => ($active ? theme.color.clayBg : 'transparent')};
  color: ${({ $active, theme }) => ($active ? theme.color.clayHi : theme.color.muted)};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;

  &:hover {
    color: ${({ theme }) => theme.color.ink};
    border-color: ${({ theme }) => theme.color.clayLine};
  }
`;

const RetentionValue = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.serif};
  font-size: 56px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -.03em;
`;

const RetentionMeta = styled.p`
  margin: 8px 0 0;
  color: ${({ theme }) => theme.color.muted};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 10px;
`;

const Chart = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 140px;
  padding-top: 8px;
`;

const BarWrap = styled.div`
  display: flex;
  align-items: flex-end;
  flex: 1;
  min-width: 0;
  height: 100%;
`;

const Bar = styled.span<{ $height: number; $count: number }>`
  display: block;
  width: 100%;
  min-height: 2px;
  height: ${({ $height }) => `${$height}%`};
  border-radius: 2px 2px 0 0;
  background: ${({ theme, $count }) => ($count === 0 ? theme.color.panel3 : theme.color.clay)};
  opacity: ${({ $count }) => ($count === 0 ? 1 : 0.78)};
`;

const ChartFoot = styled.div`
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  color: ${({ theme }) => theme.color.faint};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 9px;
`;

function level(count: number, max: number): number {
  if (count === 0 || max === 0) return 0;
  const ratio = count / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

export function StatsView() {
  const stats = useAtomValue(statsAtom);
  const decks = useAtomValue(decksAtom);
  const deckId = useAtomValue(retentionDeckAtom);
  const setDeckId = useSetAtom(retentionDeckAtom);
  const retentionDays = useAtomValue(retentionDaysAtom);
  const setRetentionDays = useSetAtom(retentionDaysAtom);
  const now = stats.now;

  const days = heatmapDays(now);
  const counts = new Map(stats.heatmap.map((item) => [item.day, item.count]));
  const total = stats.heatmap.reduce((sum, item) => sum + item.count, 0);
  const max = stats.heatmap.reduce((top, item) => Math.max(top, item.count), 0);
  const leading = (new Date(
    Number(days[0].slice(0, 4)),
    Number(days[0].slice(5, 7)) - 1,
    Number(days[0].slice(8, 10)),
  ).getDay() + 6) % 7;
  const columns = Math.ceil((leading + days.length) / 7);
  const monthLabels = days.flatMap((day, index) => {
    const previous = index === 0 ? '' : days[index - 1].slice(0, 7);
    return day.slice(0, 7) === previous
      ? []
      : [{ label: `T${Number(day.slice(5, 7))}`, column: Math.floor((leading + index) / 7) }];
  });

  const forecast = forecastDays(now);
  const forecastCounts = new Map(stats.forecast.map((item) => [item.day, item.count]));
  const forecastTotal = stats.forecast.reduce((sum, item) => sum + item.count, 0);
  const forecastMax = stats.forecast.reduce((top, item) => Math.max(top, item.count), 0);
  const percent = stats.retention.reviews === 0
    ? null
    : Math.round((stats.retention.remembered / stats.retention.reviews) * 100);

  return (
    <Page>
      <PageHeader
        eyebrow="Dữ liệu"
        title="Thống kê"
        meta="365 ngày gần nhất · giờ địa phương"
        actions={<Pill tone="clay">{stats.streak} ngày liên tiếp</Pill>}
      />

      <Panel>
        <PanelHead>
          <div>
            <h2>Nhịp học</h2>
            <p>{total} lượt ôn trong 365 ngày</p>
          </div>
          <Legend aria-hidden="true">
            <span>ít</span>
            <Cell $level={1} />
            <Cell $level={2} />
            <Cell $level={3} />
            <Cell $level={4} />
            <span>nhiều</span>
          </Legend>
        </PanelHead>

        {total === 0 ? (
          <EmptyState
            title="Chưa có lượt ôn"
            description="Học thẻ đầu tiên để bắt đầu chuỗi ngày và heatmap."
          />
        ) : (
          <Scroll>
            <Months $width={columns * 13}>
              {monthLabels.map(({ label, column }) => (
                <Month key={`${label}-${column}`} style={{ left: column * 13 }}>{label}</Month>
              ))}
            </Months>
            <Grid>
              {Array.from({ length: leading }, (_, index) => (
                <Blank key={`blank-${index}`} />
              ))}
              {days.map((day) => {
                const count = counts.get(day) ?? 0;
                return (
                  <Cell
                    key={day}
                    $level={level(count, max)}
                    role="img"
                    aria-label={`${day}: ${count} lượt ôn`}
                    title={`${day}: ${count} lượt ôn`}
                  />
                );
              })}
            </Grid>
          </Scroll>
        )}
      </Panel>

      <Panels>
        <Panel>
          <PanelHead>
            <div>
              <h2>Tỉ lệ nhớ</h2>
              <p>Again là quên; Hard/Good/Easy là nhớ.</p>
            </div>
          </PanelHead>

          <Controls>
            <DeckField>
              <Label htmlFor="retention-deck">Bộ thẻ</Label>
              <Select
                id="retention-deck"
                value={deckId ?? 'all'}
                onChange={(event) => {
                  const value = event.target.value;
                  setDeckId(value === 'all' ? null : Number(value));
                }}
              >
                <option value="all">Tất cả bộ thẻ</option>
                {decks.map((deck) => (
                  <option key={deck.id} value={deck.id}>{deck.name}</option>
                ))}
              </Select>
            </DeckField>
            <Range role="group" aria-label="Khoảng thời gian">
              {RANGES.map((range) => (
                <RangeButton
                  key={range}
                  type="button"
                  $active={range === retentionDays}
                  aria-pressed={range === retentionDays}
                  onClick={() => setRetentionDays(range)}
                >
                  {range} ngày
                </RangeButton>
              ))}
            </Range>
          </Controls>

          <RetentionValue>{percent === null ? '—' : `${percent}%`}</RetentionValue>
          <RetentionMeta>
            {percent === null
              ? 'Chưa có lượt ôn trong khoảng này.'
              : `${stats.retention.remembered}/${stats.retention.reviews} lượt nhớ`}
          </RetentionMeta>
        </Panel>

        <Panel>
          <PanelHead>
            <div>
              <h2>30 ngày tới</h2>
              <p>{forecastTotal} thẻ đến hạn</p>
            </div>
          </PanelHead>

          {forecastTotal === 0 ? (
            <EmptyState
              title="Chưa có thẻ đến hạn"
              description="30 ngày tới chưa có thẻ nào cần ôn."
            />
          ) : (
            <>
              <Chart>
                {forecast.map((day) => {
                  const count = forecastCounts.get(day) ?? 0;
                  return (
                    <BarWrap key={day}>
                      <Bar
                        $height={forecastMax === 0 ? 0 : (count / forecastMax) * 100}
                        $count={count}
                        role="img"
                        aria-label={`${day}: ${count} thẻ đến hạn`}
                        title={`${day}: ${count} thẻ đến hạn`}
                      />
                    </BarWrap>
                  );
                })}
              </Chart>
              <ChartFoot>
                <span>Hôm nay</span>
                <span>+29 ngày</span>
              </ChartFoot>
            </>
          )}
        </Panel>
      </Panels>
    </Page>
  );
}
