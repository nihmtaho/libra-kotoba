import styled from 'styled-components';
import { Button } from '../../ui/Button';

const Group = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;

  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`;

export interface ClozeChoicesProps {
  choices: readonly string[];
  answer: string;
  picked: string | null;
  onPick: (choice: string) => void;
}

export function ClozeChoices({ choices, answer, picked, onPick }: ClozeChoicesProps) {
  return (
    <Group role="group" aria-label="Chọn đáp án cloze">
      {choices.map((choice) => (
        <Button
          key={choice}
          variant={picked === choice ? (choice === answer ? 'primary' : 'danger') : 'secondary'}
          aria-pressed={picked === choice}
          disabled={picked !== null}
          onClick={() => onPick(choice)}
        >
          {choice}
        </Button>
      ))}
    </Group>
  );
}
