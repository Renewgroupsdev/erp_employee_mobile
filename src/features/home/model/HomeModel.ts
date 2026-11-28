export interface HomeData {
  title: string;
  description: string;
  buttonText: string;
}

class HomeModel {

  getHomeData(): HomeData {
    return {
      title: 'Welcome Home',
      description: 'Automatic Light and Dark Theme using MVVM.',
      buttonText: 'Get Started',
    };
  }

}

export default new HomeModel();