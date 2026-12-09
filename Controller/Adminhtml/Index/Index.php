<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Controller\Adminhtml\Index;

use Magento\Backend\App\Action;
use Magento\Framework\App\Action\HttpGetActionInterface;
use Magento\Framework\View\Result\Page;

class Index extends Action implements HttpGetActionInterface
{
    public const ADMIN_RESOURCE = 'Magento_Cms::page';

    public function execute(): Page
    {
        /** @var Page $resultPage */
        $resultPage = $this->resultFactory->create('page');
        $resultPage->setActiveMenu('Loki_AdminCmsPage::pages');
        $resultPage->getConfig()->getTitle()->prepend((string)__('Pages'));

        return $resultPage;
    }
}
