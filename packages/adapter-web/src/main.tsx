import { render } from 'preact';
import { App } from './ui/App';
import { keepEscapeInPage } from './keep-fullscreen';
import './styles.css';

keepEscapeInPage(window);

const root = document.getElementById('app');
if (root) render(<App />, root);
