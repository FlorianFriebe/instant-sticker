/** Design reference entry: installs the fake native modules, then starts the real app in the browser. */
import './mocks';
import './fontScale';
import { registerRootComponent } from 'expo';
import Root from './Root';
registerRootComponent(Root);
