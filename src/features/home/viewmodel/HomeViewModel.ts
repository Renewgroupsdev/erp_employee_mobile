import { useState, useCallback } from 'react';

import HomeModel from '../model/HomeModel';

const useHomeViewModel = () => {

  const [data] = useState(() => HomeModel.getHomeData());

  const [count, setCount] = useState(0);

  const increment = useCallback(() => {
    setCount(previous => previous + 1);
  }, []);

  const reset = useCallback(() => {
    setCount(0);
  }, []);

  return {
    data,
    count,
    increment,
    reset,
  };
};

export default useHomeViewModel;