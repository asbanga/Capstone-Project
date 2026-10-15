import { render, screen } from '@testing-library/react-native';

import { PlaceholderScreen } from '@/components/placeholder-screen';

describe('PlaceholderScreen', () => {
  it('shows the title and the not-built note', async () => {
    await render(<PlaceholderScreen title="Map" />);

    expect(screen.getByText('Map')).toBeOnTheScreen();
    expect(screen.getByText('Not built yet.')).toBeOnTheScreen();
  });
});
