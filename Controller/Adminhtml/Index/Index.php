<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Controller\Adminhtml\Index;

use Magento\Backend\App\Action;
use Magento\Framework\App\Action\HttpGetActionInterface;
use Magento\Framework\View\Result\Page;

class Index extends Action implements HttpGetActionInterface
{
    public const ADMIN_RESOURCE = 'Magento_Cms::block';

    public function execute(): Page
    {
        /** @var Page $resultPage */
        $resultPage = $this->resultFactory->create('page');
        $resultPage->setActiveMenu('Loki_AdminCmsBlock::blocks');
        $resultPage->getConfig()->getTitle()->prepend((string)__('Blocks'));

        return $resultPage;
    }
}
